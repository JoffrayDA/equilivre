"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findDuplicate } from "./duplicates";
import {
  parseBookForm,
  parseBookPart,
  parseReadingPart,
  parseWishPart,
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
    // Livre qui était dans mes envies : il est lu, l'envie n'a plus lieu d'être.
    await supabase.from("wishes").delete().eq("book_id", bookId);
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

/**
 * Nouvelle envie. Si le livre est déjà connu (même ISBN, ou même titre et
 * auteur), l'envie s'y rattache au lieu de créer un doublon.
 */
export async function creerEnvie(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const values = valuesFromFormData(fd);
  const book = parseBookPart(values);
  const wish = parseWishPart(values);
  if (!book.ok || !wish.ok) {
    return fail(prev, values, { ...(book.ok ? {} : book.errors), ...(wish.ok ? {} : wish.errors) });
  }

  const supabase = await createClient();
  const { data: books, error: listError } = await supabase.from("books").select("id, title, author, isbn");
  if (listError) {
    console.error("creerEnvie/doublons", listError);
    return fail(prev, values, {}, SAVE_ERROR);
  }

  let bookId = findDuplicate(book.data, books)?.id ?? null;
  const created = !bookId;
  if (!bookId) {
    const { data, error } = await supabase.from("books").insert(book.data).select("id").single();
    if (error || !data) {
      console.error("creerEnvie/books", error);
      return fail(prev, values, {}, SAVE_ERROR);
    }
    bookId = data.id;
  }

  const { error } = await supabase.from("wishes").insert({ ...wish.data, book_id: bookId });
  if (error) {
    if (created) await supabase.from("books").delete().eq("id", bookId);
    if (error.code === "23505") return fail(prev, values, {}, "Ce livre est déjà dans vos envies.");
    console.error("creerEnvie/wishes", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }
  redirect("/envies");
}

/** « Je l'ai lu » : l'envie devient une lecture (fonction SQL mark_wish_read), puis note et commentaire. */
export async function marquerLu(prev: BookFormState, fd: FormData): Promise<BookFormState> {
  const wishId = String(fd.get("wishId") ?? "");
  const bookId = String(fd.get("bookId") ?? "");
  const values = valuesFromFormData(fd);
  const parsed = parseReadingPart(values, new Date().getFullYear());
  if (!parsed.ok) return fail(prev, values, parsed.errors);
  const { format, finished_on, finished_year, rating, favorite, comment } = parsed.data;

  const supabase = await createClient();
  const { data: readingId, error } = await supabase.rpc("mark_wish_read", {
    p_wish_id: wishId,
    p_finished_on: finished_on,
    p_finished_year: finished_year,
    p_format: format,
  });
  if (error || !readingId) {
    console.error("marquerLu", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }

  if (rating !== null || favorite || comment !== null) {
    const { error: updateError } = await supabase
      .from("readings")
      .update({ rating, favorite, comment })
      .eq("id", readingId);
    // La lecture existe déjà : on n'annule pas, la note pourra être ajoutée depuis la fiche.
    if (updateError) console.error("marquerLu/details", updateError);
  }
  redirect(`/livre/${bookId}`);
}

/** Passe une envie « à acheter » en « à lire » (livre acheté). */
export async function envieAchetee(fd: FormData): Promise<void> {
  const wishId = String(fd.get("wishId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("wishes").update({ kind: "lire" }).eq("id", wishId);
  if (error) {
    console.error("envieAchetee", error);
    throw new Error("La modification a échoué. Réessayez.");
  }
  redirect("/envies");
}

/** Retire une envie ; le livre disparaît aussi s'il n'a aucune lecture. */
export async function supprimerEnvie(fd: FormData): Promise<void> {
  const wishId = String(fd.get("wishId") ?? "");
  const bookId = String(fd.get("bookId") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.from("wishes").delete().eq("id", wishId);
  if (error) {
    console.error("supprimerEnvie", error);
    throw new Error("La suppression a échoué. Réessayez.");
  }
  const { count } = await supabase
    .from("readings")
    .select("id", { count: "exact", head: true })
    .eq("book_id", bookId);
  if (count === 0) await supabase.from("books").delete().eq("id", bookId);
  redirect("/envies");
}
