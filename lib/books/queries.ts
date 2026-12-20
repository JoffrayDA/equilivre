import "server-only";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un livre et ses lectures (la plus récente d'abord), ou null s'il n'existe pas. La RLS filtre. */
export async function getBookWithReadings(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select("*, readings(*), current_reads(*), wishes(id, kind, note)")
    .eq("id", id)
    .order("finished_year", { referencedTable: "readings", ascending: false, nullsFirst: false })
    .order("finished_on", { referencedTable: "readings", ascending: false, nullsFirst: false })
    .maybeSingle();
  if (error) throw new Error(`Lecture du livre impossible : ${error.message}`);
  return data;
}

/** Toutes mes lectures avec leur livre, de la plus récente à la plus ancienne. */
export async function getReadingsWithBooks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("readings")
    .select("id, finished_on, finished_year, favorite, created_at, book:books(id, title, author, cover_url, genre, cover_motif)")
    .order("finished_year", { ascending: false, nullsFirst: false })
    .order("finished_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Lecture des lectures impossible : ${error.message}`);
  return data;
}

/** Tous les livres avec leurs lectures, leur lecture en cours et leur envie (la page trie et filtre). */
export async function getLibraryBooks() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select(
      "id, title, author, cover_url, genre, cover_motif, series, series_index, lent_to, created_at, readings(finished_on, finished_year, rating, favorite, format, created_at), current_reads(started_on), wishes(kind)",
    );
  if (error) throw new Error(`Lecture de la bibliothèque impossible : ${error.message}`);
  return data;
}

/** Mes envies avec leur livre, la plus récente d'abord. */
export async function getWishes() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishes")
    .select("id, kind, note, created_at, book:books(id, title, author, cover_url, pages, genre, cover_motif)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Lecture des envies impossible : ${error.message}`);
  return data;
}

/** Une envie et son livre, ou null. La RLS filtre. */
export async function getWish(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wishes")
    .select("id, kind, book:books(id, title, author)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Lecture de l’envie impossible : ${error.message}`);
  return data;
}

/** Lectures avec ce qu'il faut pour le bilan (note, genre, pages). */
export async function getBilanReadings() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("readings")
    .select("id, finished_on, finished_year, rating, favorite, format, book:books(id, title, author, genre, pages, cover_url, cover_motif)");
  if (error) throw new Error(`Lecture du bilan impossible : ${error.message}`);
  return data;
}

/** Mes lectures en cours, la plus récemment commencée d'abord. */
export async function getCurrentReads() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("current_reads")
    .select("id, started_on, current_page, book:books(id, title, author, cover_url, pages, genre, cover_motif)")
    .order("started_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Lecture des livres en cours impossible : ${error.message}`);
  return data;
}

/** Les livres d'une même série, par numéro de tome. */
export async function getSeriesBooks(series: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select("id, title, series_index")
    .eq("series", series)
    .order("series_index", { ascending: true, nullsFirst: false })
    .order("title");
  if (error) throw new Error(`Lecture de la série impossible : ${error.message}`);
  return data;
}

/** Objectif de livres pour une année, ou null. */
export async function getGoal(year: number) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("reading_goals").select("target").eq("year", year).maybeSingle();
  if (error) throw new Error(`Lecture de l’objectif impossible : ${error.message}`);
  return data?.target ?? null;
}

/** Tout, pour l'export : chaque livre avec ses lectures, sa lecture en cours et son envie. */
export async function getEverything() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select(
      "title, author, isbn, genre, pages, series, series_index, lent_to, readings(finished_on, finished_year, format, rating, favorite, comment), current_reads(id), wishes(kind)",
    )
    .order("title");
  if (error) throw new Error(`Lecture des données impossible : ${error.message}`);
  return data;
}
