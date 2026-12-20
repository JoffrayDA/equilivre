"use server";

import { createClient } from "@/lib/supabase/server";
import { findCovers } from "./covers";

/** Couvertures proposées pour le livre en cours de saisie (titre, auteur, ISBN du formulaire). */
export async function trouverCouvertures(book: { title: string; author: string; isbn: string }): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return [];
  return findCovers(
    { title: book.title.slice(0, 300), author: book.author.slice(0, 300) || null, isbn: book.isbn.slice(0, 20) || null },
    { googleKey: process.env.GOOGLE_BOOKS_API_KEY },
  );
}
