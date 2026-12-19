import { describe, expect, it } from "vitest";
import { parseLoan } from "@/lib/books/loan";

describe("parseLoan", () => {
  it("garde le nom et la date", () => {
    expect(parseLoan(" Paul ", "2026-03-03")).toEqual({ ok: true, lent_to: "Paul", lent_on: "2026-03-03" });
    expect(parseLoan("Paul", "")).toEqual({ ok: true, lent_to: "Paul", lent_on: null });
  });

  it("refuse sans nom ou avec une date mal formée", () => {
    expect(parseLoan("  ", "").ok).toBe(false);
    expect(parseLoan("Paul", "03/03/2026").ok).toBe(false);
  });
});
