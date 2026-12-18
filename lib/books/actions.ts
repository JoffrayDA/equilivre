"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseBookForm, valuesFromFormData, type BookFormErrors, type BookFormValues } from "./form";

export type BookFormState = {
  values: BookFormValues;
  errors: BookFormErrors;
  formError: string | null;
  /** Change à chaque envoi : le formulaire se recrée avec les valeurs saisies. */
  attempt: number;
};

const SAVE_ERROR = "L’enregistrement a échoué. Vérifiez votre connexion et réessayez.";

function fail(prev: BookFormState, values: BookFormValues, errors: BookFormErrors, formError: string | null = null) {
  return { values, errors, formError, attempt: prev.attempt + 1 };
}

export async function creerLivre(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const values = valuesFromFormData(fd);
  const parsed = parseBookForm(values, new Date().getFullYear());
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const { data: book, error } = await supabase
    .from("books")
    .insert({ ...parsed.data.book, source: "manual" })
    .select("id")
    .single();
  if (error || !book) {
    console.error("creerLivre/books", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }

  const { error: readingError } = await supabase
    .from("readings")
    .insert({ ...parsed.data.reading, book_id: book.id });
  if (readingError) {
    console.error("creerLivre/readings", readingError);
    await supabase.from("books").delete().eq("id", book.id); // pas de livre à moitié créé
    return fail(prev, values, {}, SAVE_ERROR);
  }

  redirect(`/livre/${book.id}`);
}

export async function modifierLivre(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const bookId = String(fd.get("bookId") ?? "");
  const readingId = String(fd.get("readingId") ?? "");
  const values = valuesFromFormData(fd);
  const parsed = parseBookForm(values, new Date().getFullYear());
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const { error } = await supabase.from("books").update(parsed.data.book).eq("id", bookId);
  if (error) {
    console.error("modifierLivre/books", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }

  const { error: readingError } = readingId
    ? await supabase.from("readings").update(parsed.data.reading).eq("id", readingId).eq("book_id", bookId)
    : await supabase.from("readings").insert({ ...parsed.data.reading, book_id: bookId });
  if (readingError) {
    console.error("modifierLivre/readings", readingError);
    return fail(prev, values, {}, SAVE_ERROR);
  }

  redirect(`/livre/${bookId}`);
}

export async function supprimerLivre(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("books").delete().eq("id", bookId);
  if (error) {
    console.error("supprimerLivre", error);
    throw new Error("La suppression a échoué. Réessayez.");
  }
  redirect("/");
}
