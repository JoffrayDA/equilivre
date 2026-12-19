"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseGoal } from "./goal";

/** Fixe (ou retire, si vide) l'objectif de livres de l'année. */
export async function fixerObjectif(fd: FormData): Promise<void> {
  const year = Number(fd.get("year"));
  const parsed = parseGoal(String(fd.get("target") ?? ""));
  if (!Number.isInteger(year) || year < 1900 || year > 2200 || !parsed.ok) {
    throw new Error("Indiquez un nombre de livres entre 1 et 1 000.");
  }

  const supabase = await createClient();
  const { error } =
    parsed.target === null
      ? await supabase.from("reading_goals").delete().eq("year", year)
      : await supabase.from("reading_goals").upsert({ year, target: parsed.target }, { onConflict: "user_id,year" });
  if (error) {
    console.error("fixerObjectif", error);
    throw new Error("L’objectif n’a pas été enregistré. Réessayez.");
  }
  redirect(`/bilan?annee=${year}`);
}
