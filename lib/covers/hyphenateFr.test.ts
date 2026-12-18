import { hyphenateSync } from "hyphen/fr";
import { describe, expect, it } from "vitest";
import { hyphenateFr } from "@/lib/covers/hyphenateFr";

const WORDS = [
  "Anticonstitutionnellement", "Chroniques", "Siddhartha", "introuvable", "bibliothécaire",
  "Karénine", "Misérables", "Extraordinairement", "incompréhensible", "Bibliothèque",
  "steppes", "Promesse", "Vingt", "lieues", "œuvre", "Barjavel", "Tolstoï", "Ô", "été",
];

describe("hyphenateFr", () => {
  it("donne les mêmes coupures que le paquet hyphen", () => {
    for (const word of WORDS) {
      expect(hyphenateFr(word).join("|"), word).toBe(hyphenateSync(word, { hyphenChar: "|" }));
    }
  });

  it("garde la ponctuation et ne coupe que les suites de lettres", () => {
    expect(hyphenateFr("L’Atlas").join("|")).toBe("L’At|las");
    expect(hyphenateFr("L’île").join("|")).toBe("L’île");
    expect(hyphenateFr("(introuvable)").join("|")).toBe("(in|trou|vable)");
    expect(hyphenateFr("Peut-être").join("")).toBe("Peut-être");
  });

  it("ne lit jamais l'horloge", () => {
    const spy = globalThis.Date;
    globalThis.Date = function () {
      throw new Error("new Date() interdit");
    } as unknown as DateConstructor;
    try {
      expect(hyphenateFr("Anticonstitutionnellement").length).toBeGreaterThan(1);
    } finally {
      globalThis.Date = spy;
    }
  });
});
