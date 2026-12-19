import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/books/csv";
import { exportCsv, isoDate, parseImport, type TransferRow } from "@/lib/books/transfer";

describe("csv", () => {
  it("lit guillemets, séparateurs et retours à la ligne dans un champ", () => {
    expect(parseCsv('a;b\r\n"x;1";"dit ""bonjour""\nfin"\r\n')).toEqual([
      ["a", "b"],
      ["x;1", 'dit "bonjour"\nfin'],
    ]);
  });

  it("devine la virgule", () => {
    expect(parseCsv("Title,Author\nDune,Herbert")).toEqual([["Title", "Author"], ["Dune", "Herbert"]]);
  });

  it("écrit avec BOM et protège les champs", () => {
    expect(toCsv(["a", "b"], [["x;y", null]])).toBe('﻿a;b\r\n"x;y";\r\n');
  });
});

describe("isoDate", () => {
  it("lit les formats courants", () => {
    expect(isoDate("2024/03/15")).toBe("2024-03-15");
    expect(isoDate("2024-3-5")).toBe("2024-03-05");
    expect(isoDate("15/03/2024")).toBe("2024-03-15");
    expect(isoDate("2024/02/30")).toBeNull();
    expect(isoDate("")).toBeNull();
  });
});

const ROW: TransferRow = {
  title: "Les Misérables I", author: "Victor Hugo", isbn: "9782070409228", genre: "classique", pages: 1000,
  series: "Les Misérables", seriesIndex: 1, status: "lu", finishedOn: "2025-03-01", finishedYear: 2025,
  format: "papier", rating: 5, favorite: true, comment: "Immense ; « bouleversant »", lentTo: "Paul",
};

describe("export / import Équilivre", () => {
  it("relit son propre export à l'identique", () => {
    const others: TransferRow[] = [
      { ...ROW, title: "Dune", series: null, seriesIndex: null, status: "en_cours", finishedOn: null, finishedYear: null, favorite: false, rating: null, comment: null, lentTo: null, isbn: null, genre: null, format: null },
      { ...ROW, title: "Ravage", status: "envie_acheter", finishedOn: null, finishedYear: null, series: null, seriesIndex: null, favorite: false, rating: null, comment: null, lentTo: null, isbn: null, format: null },
      { ...ROW, title: "Germinal", status: "pile", finishedOn: null, finishedYear: null, series: null, seriesIndex: null, favorite: false, rating: null, comment: null, lentTo: null, isbn: null, format: null },
    ];
    const parsed = parseImport(exportCsv([ROW, ...others]));
    expect(parsed).toEqual({ ok: true, source: "equilivre", rows: [ROW, ...others], skipped: 0 });
  });
});

describe("anciens exports", () => {
  it("« envie à lire » (livre pas encore acheté) revient en « à acheter »", () => {
    const csv = exportCsv([ROW]).replace(";lu;", ";envie à lire;");
    const parsed = parseImport(csv);
    expect(parsed.ok && parsed.rows[0].status).toBe("envie_acheter");
  });
});

describe("import Goodreads", () => {
  const csv = [
    "Book Id,Title,Author,Author l-f,Additional Authors,ISBN,ISBN13,My Rating,Average Rating,Publisher,Binding,Number of Pages,Year Published,Original Publication Year,Date Read,Date Added,Bookshelves,Bookshelves with positions,Exclusive Shelf,My Review,Spoiler,Private Notes,Read Count,Owned Copies",
    '1,Dune,Frank Herbert,"Herbert, Frank",,"=""0441013597""","=""9780441013593""",5,4.27,Ace,Paperback,604,2005,1965,2024/03/15,2024/01/02,favorites,favorites (#1),read,Superbe<br/>livre,,,1,0',
    '2,Ravage,René Barjavel,"Barjavel, René",,"=""""","=""""",0,4.0,Folio,Kindle Edition,,1972,1943,,2024/05/01,,,currently-reading,,,,0,0',
    '3,Germinal,Émile Zola,"Zola, Émile",,,,0,4.0,,,,,,,2024/06/01,,,to-read,,,,0,0',
  ].join("\n");

  it("convertit les trois étagères", () => {
    const parsed = parseImport(csv);
    expect(parsed.ok && parsed.source).toBe("goodreads");
    if (!parsed.ok) return;
    const [dune, ravage, germinal] = parsed.rows;
    expect(dune).toMatchObject({
      title: "Dune", author: "Frank Herbert", isbn: "9780441013593", pages: 604, status: "lu",
      finishedOn: "2024-03-15", finishedYear: 2024, rating: 5, favorite: true, comment: "Superbe\nlivre",
    });
    expect(ravage).toMatchObject({ status: "en_cours", isbn: null, rating: null, format: "liseuse", finishedYear: null });
    expect(germinal).toMatchObject({ status: "envie_acheter" });
  });
});

describe("fichiers refusés", () => {
  it("vide ou format inconnu", () => {
    expect(parseImport("").ok).toBe(false);
    expect(parseImport("Nom,Prix\nx,1").ok).toBe(false);
  });
});
