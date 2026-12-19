import type { Genre } from "@/lib/supabase/database.types";

/**
 * Devine un genre de la liste fixe à partir des sujets Open Library
 * ou des catégories Google Books. Les règles précises passent avant « roman ».
 */
const RULES: ReadonlyArray<[Genre, RegExp]> = [
  ["bd", /comic|bande dessin|manga|graphic novel/],
  ["jeunesse", /juvenile|children|jeunesse|young adult|enfant/],
  ["science-fiction", /science.?fiction|dystop|space opera/],
  ["fantasy", /fantasy|fantastique|fantastic/],
  ["policier", /detective|mystery|thriller|crime|policier|polar|suspense/],
  ["poesie", /poetry|poésie|poesie|poems|poèmes/],
  ["theatre", /drama|théâtre|theatre|plays|comédie|tragédie/],
  ["biographie", /biograph|memoir|mémoires|autobiograph/],
  ["developpement-personnel", /self.?help|développement personnel|personal development|psychologie positive/],
  // « History » seul est trop vague (sujets du type « Bouddhisme — Histoire »).
  ["historique", /historical fiction|roman historique|fiction historique/],
  ["classique", /classic|classique/],
  ["essai", /essay|essai|philosoph|social science|political science/],
  ["roman", /fiction|roman|novel/],
];

export function guessGenre(subjects: readonly string[] | null | undefined): Genre | null {
  if (!subjects || subjects.length === 0) return null;
  const text = subjects.join(" | ").toLowerCase();
  for (const [genre, pattern] of RULES) {
    if (pattern.test(text)) return genre;
  }
  return null;
}
