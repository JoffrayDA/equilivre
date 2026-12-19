"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findDuplicate } from "./duplicates";
import {
  parseBookForm,
  parseBookPart,
  parseReadingPart,
  valuesFromFormData,
  type BookFormErrors,
  type BookFormValues,
} from "./form";

export type BookFormState = {
  values: BookFormValues;
  errors: BookFormErrors;
  formError: string | null;
  /** Livre déjà présent : proposer une relecture plutôt qu'un doublon. */
  duplicate: { id: string; title: string; author: string | null } | null;
  /** Change à chaque envoi : le formulaire se recrée avec les valeurs saisies. */
  attempt: number;
};

const SAVE_ERROR = "L’enregistrement a échoué. Vérifiez votre connexion et réessayez.";

function fail(prev: BookFormState, values: BookFormValues, errors: BookFormErrors, formError: string | null = null) {
  return { values, errors, formError, duplicate: null, attempt: prev.attempt + 1 };
}

/**
 * Ajout d'un livre et de sa lecture. Si le livre existe déjà, propose d'abord
 * d'y ajouter une relecture (`doublon=relecture`) ou de créer un autre livre (`doublon=nouveau`).
 */
export async function creerLivre(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const values = valuesFromFormData(fd);
  const parsed = parseBookForm(values, new Date().getFullYear());
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const choice = fd.get("doublon");

  if (choice === "relecture") {
    const bookId = String(fd.get("existingBookId") ?? "");
    const { error } = await supabase.from("readings").insert({ ...parsed.data.reading, book_id: bookId });
    if (error) {
      console.error("creerLivre/relecture", error);
      return fail(prev, values, {}, SAVE_ERROR);
    }
    redirect(`/livre/${bookId}`);
  }

  if (choice !== "nouveau") {
    const { data: books, error } = await supabase.from("books").select("id, title, author, isbn");
    if (error) {
      console.error("creerLivre/doublons", error);
      return fail(prev, values, {}, SAVE_ERROR);
    }
    const duplicate = findDuplicate(parsed.data.book, books);
    if (duplicate) {
      return {
        ...fail(prev, values, {}),
        duplicate: { id: duplicate.id, title: duplicate.title, author: duplicate.author },
      };
    }
  }

  const { data: book, error } = await supabase.from("books").insert(parsed.data.book).select("id").single();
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

/** Modifie le livre seul (titre, auteur, genre, pages, couverture). */
export async function modifierLivre(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const bookId = String(fd.get("bookId") ?? "");
  const values = valuesFromFormData(fd);
  const parsed = parseBookPart(values);
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const { error } = await supabase.from("books").update(parsed.data).eq("id", bookId);
  if (error) {
    console.error("modifierLivre", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }
  redirect(`/livre/${bookId}`);
}

/** Ajoute une lecture (relecture) au livre, ou modifie une lecture existante. */
export async function enregistrerLecture(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const bookId = String(fd.get("bookId") ?? "");
  const readingId = String(fd.get("readingId") ?? "");
  const values = valuesFromFormData(fd);
  const parsed = parseReadingPart(values, new Date().getFullYear());
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const { error } = readingId
    ? await supabase.from("readings").update(parsed.data).eq("id", readingId).eq("book_id", bookId)
    : await supabase.from("readings").insert({ ...parsed.data, book_id: bookId });
  if (error) {
    console.error("enregistrerLecture", error);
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

/** Supprime une lecture, seulement s'il en reste une autre (sinon, on supprime le livre). */
export async function supprimerLecture(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const readingId = String(fd.get("readingId") ?? "");
  const supabase = await createClient();

  const { count, error: countError } = await supabase
    .from("readings")
    .select("id", { count: "exact", head: true })
    .eq("book_id", bookId);
  if (countError || (count ?? 0) < 2) {
    console.error("supprimerLecture/count", countError);
    throw new Error("Impossible de supprimer la seule lecture : supprimez plutôt le livre.");
  }

  const { error } = await supabase.from("readings").delete().eq("id", readingId).eq("book_id", bookId);
  if (error) {
    console.error("supprimerLecture", error);
    throw new Error("La suppression a échoué. Réessayez.");
  }
  redirect(`/livre/${bookId}`);
}
