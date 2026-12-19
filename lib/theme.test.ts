import { describe, expect, it } from "vitest";
import { THEME_COLORS, THEME_SCRIPT } from "@/lib/theme";

describe("thème", () => {
  it("le script est du JavaScript valide", () => {
    expect(() => new Function(THEME_SCRIPT)).not.toThrow();
  });

  it("couleurs de barre = fonds de page des jetons", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("styles/tokens.css", "utf-8");
    const bg = [...css.matchAll(/--color-bg:\s*(#[0-9a-f]{6})/g)].map((m) => m[1]);
    expect(bg).toEqual([THEME_COLORS.creme, THEME_COLORS.moderne]);
  });
});
