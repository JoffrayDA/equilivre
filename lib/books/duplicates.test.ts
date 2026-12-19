import { describe, expect, it } from "vitest";
import { findDuplicate } from "@/lib/books/duplicates";

const books = [
  { id: "1", title: "La Promesse de l'aube", author: "Romain Gary", isbn: "9782070363735" },
  { id: "2", title: "Ravage", author: null, isbn: null },
  { id: "3", title: "Les Misérables", author: "Victor Hugo", isbn: null },
];

describe("findDuplicate", () => {
  it("même titre et même auteur, accents et casse ignorés", () => {
    expect(findDuplicate({ title: "la promesse de l’aube", author: "R. Gary", isbn: null }, books)?.id).toBe("1");
    expect(findDuplicate({ title: "Les miserables", author: "Hugo", isbn: null }, books)?.id).toBe("3");
  });

  it("même ISBN, même si le titre diffère", () => {
    expect(findDuplicate({ title: "Promise at Dawn", author: null, isbn: "9782070363735" }, books)?.id).toBe("1");
  });

  it("auteur manquant d'un côté : proposé quand même", () => {
    expect(findDuplicate({ title: "Ravage", author: "René Barjavel", isbn: null }, books)?.id).toBe("2");
    expect(findDuplicate({ title: "Les Misérables", author: null, isbn: null }, books)?.id).toBe("3");
  });

  it("même titre, autre auteur : pas un doublon", () => {
    expect(findDuplicate({ title: "Les Misérables", author: "Claude-Michel Schönberg", isbn: null }, books)).toBeNull();
    expect(findDuplicate({ title: "Siddhartha", author: "Hermann Hesse", isbn: null }, books)).toBeNull();
  });
});
