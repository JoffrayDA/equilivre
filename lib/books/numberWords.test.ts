import { describe, expect, it } from "vitest";
import { bookCountLabel, numberToFrenchWords } from "@/lib/books/numberWords";

describe("numberToFrenchWords", () => {
  it.each([
    [0, "zéro"], [1, "un"], [6, "six"], [16, "seize"], [17, "dix-sept"], [20, "vingt"],
    [21, "vingt et un"], [22, "vingt-deux"], [61, "soixante et un"], [70, "soixante-dix"],
    [71, "soixante et onze"], [72, "soixante-douze"], [77, "soixante-dix-sept"], [80, "quatre-vingts"],
    [81, "quatre-vingt-un"], [90, "quatre-vingt-dix"], [91, "quatre-vingt-onze"], [99, "quatre-vingt-dix-neuf"],
    [100, "cent"], [101, "cent un"], [180, "cent quatre-vingts"], [200, "deux cents"], [201, "deux cent un"],
    [365, "trois cent soixante-cinq"], [999, "neuf cent quatre-vingt-dix-neuf"],
  ])("%i → %s", (n, words) => {
    expect(numberToFrenchWords(n)).toBe(words);
  });

  it("revient aux chiffres au-delà de 999", () => {
    expect(numberToFrenchWords(1200)).toBe((1200).toLocaleString("fr-FR"));
  });
});

describe("bookCountLabel", () => {
  it("accorde livre au pluriel", () => {
    expect(bookCountLabel(1)).toBe("un livre");
    expect(bookCountLabel(6)).toBe("six livres");
    expect(bookCountLabel(0)).toBe("aucun livre");
  });
});
