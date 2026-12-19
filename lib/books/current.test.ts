import { describe, expect, it } from "vitest";
import { parseCurrentPage, progressPercent } from "@/lib/books/current";

describe("parseCurrentPage", () => {
  it("accepte vide, zéro et un entier", () => {
    expect(parseCurrentPage("")).toEqual({ ok: true, page: null });
    expect(parseCurrentPage(" 0 ")).toEqual({ ok: true, page: 0 });
    expect(parseCurrentPage("120")).toEqual({ ok: true, page: 120 });
  });

  it("refuse le reste", () => {
    for (const raw of ["-1", "12.5", "abc", "100000"]) expect(parseCurrentPage(raw).ok).toBe(false);
  });
});

describe("progressPercent", () => {
  it("calcule et borne le pourcentage", () => {
    expect(progressPercent(187, 374)).toBe(50);
    expect(progressPercent(500, 374)).toBe(100);
  });

  it("rien sans page ou sans total", () => {
    expect(progressPercent(null, 374)).toBeNull();
    expect(progressPercent(10, null)).toBeNull();
    expect(progressPercent(10, 0)).toBeNull();
  });
});
