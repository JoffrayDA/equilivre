const PARTICLES = new Set(["de", "du", "des", "d'", "d’", "von", "van", "der", "le", "la", "di", "da"]);

function initial(givenName: string): string {
  // « Jean-Paul » → « J.-P. »
  return givenName
    .split("-")
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toLocaleUpperCase("fr")}.`)
    .join("-");
}

/**
 * Forme courte d'un auteur pour la couverture : « Romain Gary » → « R. Gary ».
 * Garde les particules (« A. de Saint-Exupéry ») et un nom seul tel quel (« Homère »).
 * Si plusieurs auteurs (séparés par virgule ou « & »), seul le premier est gardé.
 */
export function authorShort(author: string | null | undefined): string {
  if (!author) return "";
  const first = author.split(/\s*(?:,|&|\bet\b)\s*/)[0]?.trim() ?? "";
  const words = first.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return first;

  // Le nom commence à la première particule, sinon c'est le dernier mot.
  let nameStart = words.findIndex((w, i) => i > 0 && PARTICLES.has(w.toLocaleLowerCase("fr")));
  if (nameStart === -1) nameStart = words.length - 1;

  const given = words.slice(0, nameStart).map(initial).join(" ");
  return `${given} ${words.slice(nameStart).join(" ")}`;
}
