import { describe, expect, it } from "vitest";
import { APP_NAME, APP_TAGLINE } from "@/lib/app";

describe("app", () => {
  it("expose le nom et le sous-titre", () => {
    expect(APP_NAME).toBe("Équilivre");
    expect(APP_TAGLINE).toBe("Mes lectures, année après année");
  });
});
