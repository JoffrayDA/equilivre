"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseCurrentPage } from "./current";
import { findDuplicate } from "./duplicates";
import { parseLoan } from "./loan";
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
  if (values.readingStatus === "en_cours") return creerLivreEnCours(prev, fd, values);
  if (values.readingStatus === "pile" || values.readingStatus === "acheter") {
    return ajouterEnvie(prev, { ...values, wishKind: values.readingStatus });
  }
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
    // Livre qui était dans mes envies ou en cours : il est lu.
    await supabase.from("wishes").delete().eq("book_id", bookId);
    await supabase.from("current_reads").delete().eq("book_id", bookId);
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

/** Ajout d'un livre que l'on est en train de lire : le livre, puis sa lecture en cours. */
async function creerLivreEnCours(prev: BookFormState, fd: FormData, values: BookFormValues): Promise<BookFormState> {
  const parsed = parseBookPart(values);
  if (!parsed.ok) return fail(prev, values, parsed.errors);

  const supabase = await createClient();
  const choice = fd.get("doublon");
  let bookId: string | null = null;

  if (choice === "relecture") {
    bookId = String(fd.get("existingBookId") ?? "");
  } else if (choice !== "nouveau") {
    const { data: books, error } = await supabase.from("books").select("id, title, author, isbn");
    if (error) {
      console.error("creerLivreEnCours/doublons", error);
      return fail(prev, values, {}, SAVE_ERROR);
    }
    const duplicate = findDuplicate(parsed.data, books);
    if (duplicate) {
      return {
        ...fail(prev, values, {}),
        duplicate: { id: duplicate.id, title: duplicate.title, author: duplicate.author },
      };
    }
  }

  const created = !bookId;
  if (!bookId) {
    const { data: book, error } = await supabase.from("books").insert(parsed.data).select("id").single();
    if (error || !book) {
      console.error("creerLivreEnCours/books", error);
      return fail(prev, values, {}, SAVE_ERROR);
    }
    bookId = book.id;
  }

  const { error } = await supabase.from("current_reads").insert({ book_id: bookId });
  // 23505 : déjà en cours, rien à faire.
  if (error && error.code !== "23505") {
    console.error("creerLivreEnCours/current_reads", error);
    if (created) await supabase.from("books").delete().eq("id", bookId);
    return fail(prev, values, {}, SAVE_ERROR);
  }
  await supabase.from("wishes").delete().eq("book_id", bookId);
  redirect(`/livre/${bookId}`);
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
  // Une nouvelle lecture terminée clôt la lecture en cours de ce livre, et il n'est plus « pas encore lu ».
  if (!readingId) {
    await supabase.from("current_reads").delete().eq("book_id", bookId);
    await supabase.from("wishes").delete().eq("book_id", bookId).eq("kind", "pile");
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
  return ajouterEnvie(prev, valuesFromFormData(fd));
}

/** Livre à acheter (retour à la liste) ou chez moi pas encore lu (retour à sa fiche). */
async function ajouterEnvie(prev: BookFormState, values: BookFormValues): Promise<BookFormState> {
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
    if (error.code === "23505") return fail(prev, values, {}, "Ce livre est déjà enregistré (liste d’achat ou pas encore lu).");
    console.error("creerEnvie/wishes", error);
    return fail(prev, values, {}, SAVE_ERROR);
  }
  redirect(wish.data.kind === "pile" ? `/livre/${bookId}` : "/envies");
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
  await supabase.from("current_reads").delete().eq("book_id", bookId);
  redirect(`/livre/${bookId}`);
}

/** « Acheté » : le livre quitte la liste d'achat et rejoint la bibliothèque, pas encore lu. */
export async function envieAchetee(fd: FormData): Promise<void> {
  const wishId = String(fd.get("wishId") ?? "");
  // Depuis la fiche du livre : on y reste.
  const bookId = String(fd.get("bookId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("wishes").update({ kind: "pile" }).eq("id", wishId);
  if (error) {
    console.error("envieAchetee", error);
    throw new Error("La modification a échoué. Réessayez.");
  }
  redirect(bookId ? `/livre/${bookId}` : "/envies");
}

/**
 * Coup de cœur depuis la fiche : l'ajoute à la lecture la plus récente,
 * ou le retire de toutes les lectures du livre.
 */
export async function basculerCoupDeCoeur(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const readingId = String(fd.get("readingId") ?? "");
  const on = fd.get("favorite") === "1";
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("readings").update({ favorite: true }).eq("id", readingId).eq("book_id", bookId)
    : await supabase.from("readings").update({ favorite: false }).eq("book_id", bookId);
  if (error) {
    console.error("basculerCoupDeCoeur", error);
    throw new Error("La modification a échoué. Réessayez.");
  }
  redirect(`/livre/${bookId}`);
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
  if (await isOrphan(supabase, bookId)) await supabase.from("books").delete().eq("id", bookId);
  redirect("/envies");
}

type Client = Awaited<ReturnType<typeof createClient>>;

/** Livre sans lecture terminée, ni en cours, ni envie : il ne serait plus visible nulle part. */
async function isOrphan(supabase: Client, bookId: string): Promise<boolean> {
  const counts = await Promise.all(
    (["readings", "current_reads", "wishes"] as const).map((table) =>
      supabase.from(table).select("id", { count: "exact", head: true }).eq("book_id", bookId),
    ),
  );
  if (counts.some((c) => c.error)) return false; // dans le doute, on garde le livre
  return counts.every((c) => c.count === 0);
}

// ---------------------------------------------------------------------------
// Lectures en cours
// ---------------------------------------------------------------------------

/** « Je commence » : depuis la fiche (bookId) ou depuis une envie (wishId en plus, retirée). */
export async function commencerLecture(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const wishId = String(fd.get("wishId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("current_reads").insert({ book_id: bookId });
  if (error && error.code !== "23505") {
    console.error("commencerLecture", error);
    throw new Error("Impossible de commencer cette lecture. Réessayez.");
  }
  // Commencé : il n'est plus « pas encore lu » (ni sur la liste d'achat, s'il en vient).
  if (wishId) await supabase.from("wishes").delete().eq("id", wishId);
  await supabase.from("wishes").delete().eq("book_id", bookId).eq("kind", "pile");
  redirect(`/livre/${bookId}`);
}

/** Met à jour la page où l'on en est. */
export async function noterPage(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const parsed = parseCurrentPage(String(fd.get("currentPage") ?? ""));
  if (!parsed.ok) throw new Error(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.from("current_reads").update({ current_page: parsed.page }).eq("book_id", bookId);
  if (error) {
    console.error("noterPage", error);
    throw new Error("La page n’a pas été enregistrée. Réessayez.");
  }
  redirect(`/livre/${bookId}`);
}

/**
 * « Mettre de côté » : la lecture en cours s'arrête. Un livre jamais terminé
 * reste dans la bibliothèque, « pas encore lu ».
 */
export async function mettreDeCote(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("current_reads").delete().eq("book_id", bookId);
  if (error) {
    console.error("mettreDeCote", error);
    throw new Error("La modification a échoué. Réessayez.");
  }
  if (await isOrphan(supabase, bookId)) {
    await supabase.from("wishes").insert({ book_id: bookId, kind: "pile" });
  }
  redirect(`/livre/${bookId}`);
}

// ---------------------------------------------------------------------------
// Prêts
// ---------------------------------------------------------------------------

/** Note à qui le livre est prêté (et depuis quand). */
export async function preterLivre(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const parsed = parseLoan(String(fd.get("lentTo") ?? ""), String(fd.get("lentOn") ?? ""));
  if (!parsed.ok) throw new Error(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase
    .from("books")
    .update({ lent_to: parsed.lent_to, lent_on: parsed.lent_on })
    .eq("id", bookId);
  if (error) {
    console.error("preterLivre", error);
    throw new Error("Le prêt n’a pas été enregistré. Réessayez.");
  }
  redirect(`/livre/${bookId}`);
}

/** Le livre est revenu. */
export async function livreRendu(fd: FormData): Promise<void> {
  const bookId = String(fd.get("bookId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("books").update({ lent_to: null, lent_on: null }).eq("id", bookId);
  if (error) {
    console.error("livreRendu", error);
    throw new Error("La modification a échoué. Réessayez.");
  }
  redirect(`/livre/${bookId}`);
}
