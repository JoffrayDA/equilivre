import { describe, expect, it } from "vitest";
import { isNavActive } from "@/lib/navigation";

describe("isNavActive", () => {
  it("n'active l'accueil que sur /", () => {
    expect(isNavActive("/", "/")).toBe(true);
    expect(isNavActive("/", "/envies")).toBe(false);
  });

  it("active un onglet sur sa page et ses sous-pages", () => {
    expect(isNavActive("/bilan", "/bilan")).toBe(true);
    expect(isNavActive("/bilan", "/bilan/2026")).toBe(true);
  });

  it("ne confond pas deux chemins au même préfixe", () => {
    expect(isNavActive("/bilan", "/bilans")).toBe(false);
  });
});
