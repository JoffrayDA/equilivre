import { describe, expect, it } from "vitest";
import { guessSeries, romanToNumber, tomeLabel } from "@/lib/books/series";

describe("romanToNumber", () => {
  it("lit les chiffres romains courants", () => {
    expect(romanToNumber("I")).toBe(1);
    expect(romanToNumber("iv")).toBe(4);
    expect(romanToNumber("XIV")).toBe(14);
  });

  it("refuse le reste", () => {
    expect(romanToNumber("")).toBeNull();
    expect(romanToNumber("IIII")).toBeNull();
    expect(romanToNumber("ABC")).toBeNull();
  });
});

describe("guessSeries", () => {
  it.each([
    ["Les Misérables I", "Les Misérables", 1],
    ["Les Misérables III", "Les Misérables", 3],
    ["Harry Potter, tome 2", "Harry Potter", 2],
    ["Dune (Tome 3)", "Dune", 3],
    ["Fondation - T.4", "Fondation", 4],
    ["La Horde du Contrevent, volume 1 : la traversée", "La Horde du Contrevent", 1],
  ])("%s", (title, series, index) => {
    expect(guessSeries(title)).toEqual({ series, index });
  });

  it("ne devine rien sans tome", () => {
    expect(guessSeries("Ravage")).toBeNull();
    expect(guessSeries("1984")).toBeNull();
    expect(guessSeries("Vingt mille lieues sous les mers")).toBeNull();
    expect(guessSeries("Le Siècle de Louis XIV")).toBeNull();
    expect(guessSeries("Apollo 13")).toBeNull();
  });
});

describe("tomeLabel", () => {
  it("écrit le tome à la française", () => {
    expect(tomeLabel(2)).toBe("tome 2");
    expect(tomeLabel(2.5)).toBe("tome 2,5");
  });
});
