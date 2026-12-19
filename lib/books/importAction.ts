"use server";

import { createClient } from "@/lib/supabase/server";
import { findDuplicate } from "./duplicates";
import { parseImport, type TransferRow } from "./transfer";

export type ImportState = { message: string | null; error: string | null };

const MAX_BYTES = 4 * 1024 * 1024;

const readingKey = (bookId: string, on: string | null, year: number | null) => `${bookId}|${on ?? ""}|${year ?? ""}`;

/**
 * Importe un export Équilivre ou Goodreads. Les livres déjà présents (même ISBN,
 * ou même titre et auteur) sont réutilisés ; une lecture identique n'est pas recréée.
 */
export async function importer(_prev: ImportState, fd: FormData): Promise<ImportState> {
  const file = fd.get("fichier");
  if (!(file instanceof File) || file.size === 0) return { message: null, error: "Choisissez un fichier CSV." };
  if (file.size > MAX_BYTES) return { message: null, error: "Fichier trop lourd (4 Mo au plus)." };

  const parsed = parseImport(await file.text());
  if (!parsed.ok) return { message: null, error: parsed.error };
  if (parsed.rows.length === 0) return { message: null, error: "Aucun livre trouvé dans ce fichier." };

  const supabase = await createClient();
  const fail = (step: string, error: unknown): ImportState => {
    console.error(`importer/${step}`, error);
    return { message: null, error: "L’import a échoué en cours de route. Réessayez : rien ne sera créé en double." };
  };

  // 1. Livres : existants réutilisés, nouveaux créés d'un coup (un seul par titre + auteur ou ISBN).
  const { data: existing, error: listError } = await supabase.from("books").select("id, title, author, isbn");
  if (listError) return fail("books", listError);
  const known = [...existing];
  const idOf = new Map<TransferRow, string>();
  const toCreate: TransferRow[] = [];
  for (const row of parsed.rows) {
    const found = findDuplicate(row, known);
    if (found) idOf.set(row, found.id);
    else if (!findDuplicate(row, toCreate)) toCreate.push(row);
  }
  if (toCreate.length > 0) {
    const { data: created, error } = await supabase
      .from("books")
      .insert(
        toCreate.map((r) => ({
          title: r.title,
          author: r.author,
          isbn: r.isbn,
          genre: r.genre,
          pages: r.pages,
          series: r.series,
          series_index: r.series ? r.seriesIndex : null,
          lent_to: r.lentTo,
          source: "manual" as const,
        })),
      )
      .select("id, title, author, isbn");
    if (error || !created) return fail("books/insert", error);
    known.push(...created);
  }
  for (const row of parsed.rows) {
    if (!idOf.has(row)) {
      const found = findDuplicate(row, known);
      if (found) idOf.set(row, found.id);
    }
  }

  // 2. Lectures terminées, sans recréer celles qui existent déjà.
  const { data: readings, error: readError } = await supabase
    .from("readings")
    .select("book_id, finished_on, finished_year");
  if (readError) return fail("readings", readError);
  const seen = new Set(readings.map((r) => readingKey(r.book_id, r.finished_on, r.finished_year)));
  const newReadings = parsed.rows.flatMap((r) => {
    const bookId = idOf.get(r);
    if (r.status !== "lu" || !bookId) return [];
    const key = readingKey(bookId, r.finishedOn, r.finishedYear);
    if (seen.has(key)) return [];
    seen.add(key);
    return [
      {
        book_id: bookId,
        finished_on: r.finishedOn,
        finished_year: r.finishedYear,
        format: r.format,
        rating: r.rating,
        favorite: r.favorite,
        comment: r.comment,
      },
    ];
  });
  if (newReadings.length > 0) {
    const { error } = await supabase.from("readings").insert(newReadings);
    if (error) return fail("readings/insert", error);
  }

  // 3. En cours et envies : un seul par livre, les doublons sont ignorés.
  const ids = (status: TransferRow["status"][]) => [
    ...new Set(
      parsed.rows
        .filter((r) => status.includes(r.status))
        .map((r) => idOf.get(r)!)
        .filter(Boolean),
    ),
  ];
  const current = ids(["en_cours"]);
  if (current.length > 0) {
    const { error } = await supabase.from("current_reads").upsert(
      current.map((book_id) => ({ book_id })),
      { onConflict: "user_id,book_id", ignoreDuplicates: true },
    );
    if (error) return fail("current_reads", error);
  }
  const wishRows = [
    ...new Map(
      parsed.rows.filter((r) => r.status === "envie_acheter" || r.status === "pile").map((r) => [idOf.get(r), r]),
    ).entries(),
  ]
    .filter(([id]) => id)
    .map(([book_id, r]) => ({
      book_id: book_id!,
      kind: r.status === "envie_acheter" ? ("acheter" as const) : ("pile" as const),
    }));
  if (wishRows.length > 0) {
    const { error } = await supabase
      .from("wishes")
      .upsert(wishRows, { onConflict: "user_id,book_id", ignoreDuplicates: true });
    if (error) return fail("wishes", error);
  }

  const parts = [
    `${toCreate.length} livre${toCreate.length > 1 ? "s" : ""} ajouté${toCreate.length > 1 ? "s" : ""}`,
    `${newReadings.length} lecture${newReadings.length > 1 ? "s" : ""}`,
    current.length ? `${current.length} en cours` : null,
    wishRows.length ? `${wishRows.length} envie${wishRows.length > 1 ? "s" : ""}` : null,
  ].filter(Boolean);
  const skipped = parsed.skipped ? ` ${parsed.skipped} ligne(s) sans titre ignorée(s).` : "";
  return {
    message: `Import ${parsed.source === "goodreads" ? "Goodreads" : "Équilivre"} terminé : ${parts.join(", ")}.${skipped}`,
    error: null,
  };
}
