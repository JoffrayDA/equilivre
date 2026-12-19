import { describe, expect, it } from "vitest";
import { goalProgress, parseGoal } from "@/lib/stats/goal";

describe("goalProgress", () => {
  it("calcule l'avancement et le reste", () => {
    expect(goalProgress(5, 20, 2025, new Date("2026-03-01T00:00:00Z"))).toEqual({
      done: 5, target: 20, percent: 25, remaining: 15, projected: null,
    });
  });

  it("plafonne à 100 % une fois l'objectif dépassé", () => {
    expect(goalProgress(25, 20, 2025, new Date("2026-01-01T00:00:00Z"))).toMatchObject({ percent: 100, remaining: 0 });
  });

  it("projette l'année en cours au rythme actuel", () => {
    // 1er juillet 2026 = 182e jour : 10 livres → ~20 au 31 décembre.
    expect(goalProgress(10, 30, 2026, new Date("2026-07-01T12:00:00Z")).projected).toBe(20);
  });

  it("pas de projection les deux premières semaines", () => {
    expect(goalProgress(1, 30, 2026, new Date("2026-01-05T00:00:00Z")).projected).toBeNull();
  });
});

describe("parseGoal", () => {
  it("vide = aucun objectif, sinon 1 à 1000", () => {
    expect(parseGoal("")).toEqual({ ok: true, target: null });
    expect(parseGoal(" 24 ")).toEqual({ ok: true, target: 24 });
    expect(parseGoal("0").ok).toBe(false);
    expect(parseGoal("2.5").ok).toBe(false);
    expect(parseGoal("1001").ok).toBe(false);
  });
});
