import { patterns } from "hyphen/fr";

/**
 * Césure française (algorithme de Liang, motifs TeX du paquet `hyphen`).
 * Réécrite ici car `hyphenateSync` du paquet lit l'horloge (new Date()),
 * ce que Next.js refuse pendant le pré-rendu.
 */

type Trie = { [letter: string]: TrieNode };
type TrieNode = Trie | number | [Trie, number];

const [LEVELS, TRIE] = patterns as unknown as [number[][], Trie];
const MIN_RUN_LENGTH = 5;

/** Positions (index de caractère) où un mot sans ponctuation peut être coupé. */
function breakPoints(run: string): number[] {
  const dotted = `.${run.toLocaleLowerCase("fr")}.`;
  const levels = new Array<number>(run.length + 1).fill(0);

  for (let start = 0; start + 3 <= dotted.length; start++) {
    const offset = start === 0 ? 0 : start - 1;
    let node: Trie = TRIE;
    for (const letter of dotted.slice(start)) {
      const next: TrieNode | undefined = node[letter];
      if (next === undefined) break;
      let levelIndex = -1;
      if (Array.isArray(next)) {
        node = next[0];
        levelIndex = next[1];
      } else if (typeof next === "number") {
        node = {};
        levelIndex = next;
      } else {
        node = next;
      }
      if (levelIndex < 0) continue;
      LEVELS[levelIndex].forEach((level, k) => {
        levels[offset + k] = Math.max(levels[offset + k], level);
      });
    }
  }

  levels[0] = levels[1] = levels[levels.length - 1] = levels[levels.length - 2] = 0;
  return levels.flatMap((level, i) => (level % 2 === 1 ? [i] : []));
}

/**
 * Découpe un mot en syllabes de césure. La ponctuation (apostrophe, trait d'union,
 * parenthèses…) reste collée ; seules les suites de lettres d'au moins 5 lettres
 * sont coupées.
 */
export function hyphenateFr(word: string): string[] {
  const parts: string[] = [""];
  for (const segment of word.split(/(\p{L}+)/u)) {
    if (!segment) continue;
    const isRun = /^\p{L}+$/u.test(segment);
    const points = isRun && segment.length >= MIN_RUN_LENGTH ? breakPoints(segment) : [];
    let last = 0;
    for (const point of points) {
      parts[parts.length - 1] += segment.slice(last, point);
      parts.push("");
      last = point;
    }
    parts[parts.length - 1] += segment.slice(last);
  }
  return parts;
}
