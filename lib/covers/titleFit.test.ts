import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AUTHOR_SIZES, COVER_LAYOUT, TITLE_SIZES, fitAuthor, fitTitle, syllables } from "@/lib/covers/titleFit";

const SHY = "­";

/** Aucun mot coupé sans tiret : chaque mot affiché est entier, ou coupé seulement aux U+00AD. */
function wordsAreIntact(original: string, fittedText: string) {
  const shown = fittedText.replace(/…$/, "").split(" ").map((w) => w.replaceAll(SHY, ""));
  const source = original.split(/\s+/);
  shown.forEach((w, i) => expect(w).toBe(i === shown.length - 1 ? source[i].slice(0, w.length) : source[i]));
}

describe("fitTitle", () => {
  it("garde la taille normale pour les titres de la maquette", () => {
    for (const t of ["Siddhartha", "Ravage", "Anna Karénine", "Vingt mille lieues sous les mers", "Le Loup des steppes"]) {
      expect(fitTitle(t)).toEqual({ size: "normal", text: t, truncated: false });
    }
    expect(fitTitle("La Promesse de l’aube", true).size).toBe("normal");
  });

  it("réduit la police plutôt que de couper un mot qui ne tient pas", () => {
    const fitted = fitTitle("Bibliothèque");
    expect(fitted.text).not.toContain(SHY);
    expect(fitted.size).not.toBe("normal");
  });

  it("tient compte du marque-page", () => {
    expect(fitTitle("Siddhartha").size).toBe("normal");
    const withBookmark = fitTitle("Siddhartha", true);
    expect(withBookmark.size).toBe("small");
    expect(withBookmark.text).toBe("Siddhartha");
  });

  it("coupe un mot trop long avec une césure française", () => {
    const fitted = fitTitle("Anticonstitutionnellement");
    expect(fitted.text).toContain(SHY);
    expect(fitted.text.replaceAll(SHY, "")).toBe("Anticonstitutionnellement");
    for (const part of fitted.text.split(SHY)) expect(part.length).toBeGreaterThan(1);
  });

  it("raccourcit un titre interminable après un mot entier, avec « … »", () => {
    const title =
      "Chroniques d’un été sans fin au bord du lac gelé, tome II : le retour du grand voyageur venu des montagnes lointaines";
    const fitted = fitTitle(title, true);
    expect(fitted.truncated).toBe(true);
    expect(fitted.text.endsWith("…")).toBe(true);
    wordsAreIntact(title, fitted.text);
  });

  it("ne modifie jamais les mots des titres qui tiennent", () => {
    for (const t of ["Le Très Long Voyage de la dernière bibliothécaire des îles du Nord", "Pixel vide (repli)", "Ô"]) {
      const fitted = fitTitle(t);
      expect(fitted.truncated).toBe(false);
      expect(fitted.text.replaceAll(SHY, "")).toBe(t);
    }
  });

  it("renvoie un texte vide pour un titre vide", () => {
    expect(fitTitle("   ").text).toBe("");
  });
});

describe("fitAuthor", () => {
  it("garde la taille normale pour un nom court", () => {
    expect(fitAuthor("R. Gary")).toEqual({ size: "normal", text: "R. Gary", wrap: false });
  });

  it("réduit la police d'un nom long sans le couper", () => {
    const fitted = fitAuthor("A. de La Roche");
    expect(fitted.size).not.toBe("normal");
    expect(fitted.text).toBe("A. de La Roche");
  });

  it("retire les initiales si le nom ne tient toujours pas", () => {
    const fitted = fitAuthor("A. de La Roche-Vernier-Delacourt");
    expect(fitted.text.startsWith("de La Roche")).toBe(true);
  });

  it("passe à la ligne entre deux mots en dernier recours", () => {
    const fitted = fitAuthor("M. Wolfeschlegelsteinhausenbergerdorff Montmorency");
    expect(fitted.wrap).toBe(true);
  });
});

describe("syllables", () => {
  it("suit la césure française sans laisser une lettre seule ni moins de trois en fin", () => {
    expect(syllables("Karénine")).toEqual(["Ka", "ré", "nine"]);
    expect(syllables("Siddhartha")).toEqual(["Sid", "dhar", "tha"]);
    for (const w of ["introuvable", "bibliothécaire", "Anticonstitutionnellement"]) {
      const parts = syllables(w);
      expect(parts.join("")).toBe(w);
      expect(parts[0].length).toBeGreaterThanOrEqual(2);
      expect(parts.at(-1)!.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("cohérence avec styles/tokens.css", () => {
  const css = readFileSync(join(process.cwd(), "styles/tokens.css"), "utf-8");
  const remPx = (name: string) => {
    const match = css.match(new RegExp(`${name}:\\s*([\\d.]+)rem`));
    if (!match) throw new Error(`${name} introuvable`);
    return Number(match[1]) * 16;
  };

  it("utilise les mêmes dimensions que le CSS", () => {
    expect(remPx("--cover-height")).toBe(COVER_LAYOUT.coverHeightPx);
    expect(css).toMatch(new RegExp(`--cover-ratio-default:\\s*${COVER_LAYOUT.coverRatio}\\b`));
    expect(remPx("--cover-title-size")).toBe(TITLE_SIZES.normal.px);
    expect(remPx("--cover-title-size-small")).toBe(TITLE_SIZES.small.px);
    expect(remPx("--cover-title-size-xsmall")).toBe(TITLE_SIZES.xsmall.px);
    expect(remPx("--cover-author-size")).toBe(AUTHOR_SIZES.normal);
    expect(remPx("--cover-author-size-small")).toBe(AUTHOR_SIZES.small);
    expect(remPx("--cover-author-size-xsmall")).toBe(AUTHOR_SIZES.xsmall);
  });
});
