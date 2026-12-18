import "server-only";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un livre et ses lectures (la plus récente d'abord), ou null s'il n'existe pas. La RLS filtre. */
export async function getBookWithReadings(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books")
    .select("*, readings(*)")
    .eq("id", id)
    .order("finished_year", { referencedTable: "readings", ascending: false, nullsFirst: false })
    .order("finished_on", { referencedTable: "readings", ascending: false, nullsFirst: false })
    .maybeSingle();
  if (error) throw new Error(`Lecture du livre impossible : ${error.message}`);
  return data;
}
