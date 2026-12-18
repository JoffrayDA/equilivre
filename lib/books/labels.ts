import type { BookFormat, Genre } from "@/lib/supabase/database.types";

/** Liste fixe des genres : valeur en base → libellé affiché. Ordre = ordre du menu. */
export const GENRES: ReadonlyArray<{ value: Genre; label: string }> = [
  { value: "roman", label: "Roman" },
  { value: "policier", label: "Policier & thriller" },
  { value: "science-fiction", label: "Science-fiction" },
  { value: "fantasy", label: "Fantasy" },
  { value: "classique", label: "Classique" },
  { value: "historique", label: "Historique" },
  { value: "biographie", label: "Biographie & mémoires" },
  { value: "essai", label: "Essai" },
  { value: "poesie", label: "Poésie" },
  { value: "theatre", label: "Théâtre" },
  { value: "bd", label: "BD & manga" },
  { value: "jeunesse", label: "Jeunesse" },
  { value: "developpement-personnel", label: "Développement personnel" },
  { value: "autre", label: "Autre" },
];

export const FORMATS: ReadonlyArray<{ value: BookFormat; label: string }> = [
  { value: "papier", label: "Papier" },
  { value: "liseuse", label: "Liseuse" },
  { value: "audio", label: "Audio" },
];

export function genreLabel(value: string | null): string | null {
  return GENRES.find((g) => g.value === value)?.label ?? null;
}

export function formatLabel(value: string | null): string | null {
  return FORMATS.find((f) => f.value === value)?.label ?? null;
}
