import { describe, expect, it } from "vitest";
import { authErrorMessage, safeNextPath } from "@/lib/auth/messages";

describe("authErrorMessage", () => {
  it("traduit les erreurs courantes", () => {
    expect(authErrorMessage({ code: "invalid_credentials", status: 400 })).toBe("E-mail ou mot de passe incorrect.");
    expect(authErrorMessage({ code: "email_not_confirmed", status: 400 })).toMatch(/pas encore confirmée/);
    expect(authErrorMessage({ code: "over_request_rate_limit", status: 429 })).toMatch(/Trop de tentatives/);
    expect(authErrorMessage({ status: 429 })).toMatch(/Trop de tentatives/);
  });

  it("signale un problème de réseau ou de serveur", () => {
    expect(authErrorMessage({ message: "fetch failed" })).toMatch(/joindre le serveur/);
    expect(authErrorMessage({ status: 503 })).toMatch(/joindre le serveur/);
  });

  it("a un message par défaut en français", () => {
    expect(authErrorMessage({ code: "inconnu", status: 400 })).toBe("La connexion a échoué. Réessayez.");
  });
});

describe("safeNextPath", () => {
  it("garde un chemin interne", () => {
    expect(safeNextPath("/bilan")).toBe("/bilan");
    expect(safeNextPath("/livre/123?x=1")).toBe("/livre/123?x=1");
  });

  it("refuse les adresses externes et les valeurs invalides", () => {
    for (const raw of ["//pirate.com", "/\\pirate.com", "https://pirate.com", "bilan", "", null, undefined, 42]) {
      expect(safeNextPath(raw)).toBe("/");
    }
  });

  it("ne renvoie pas vers la page de connexion", () => {
    expect(safeNextPath("/connexion")).toBe("/");
  });
});
