import { afterEach, describe, expect, it, vi } from "vitest";

import { readImpressum } from "./impressum";

const FULL = {
  IMPRESSUM_NAME: "Erika Mustermann",
  IMPRESSUM_STREET: "Musterstraße 1",
  IMPRESSUM_POSTAL_CITY: "10115 Berlin",
  IMPRESSUM_EMAIL: "erika@example.test",
};

afterEach(() => vi.unstubAllEnvs());

describe("readImpressum", () => {
  it("lists what's missing instead of showing fake details", () => {
    vi.stubEnv("IMPRESSUM_NAME", "Erika Mustermann");
    for (const key of ["IMPRESSUM_STREET", "IMPRESSUM_POSTAL_CITY", "IMPRESSUM_EMAIL"])
      vi.stubEnv(key, "");
    expect(readImpressum()).toEqual({
      ok: false,
      missing: ["IMPRESSUM_POSTAL_CITY", "IMPRESSUM_EMAIL"],
    });
  });

  it("returns the details when all are set", () => {
    for (const [key, value] of Object.entries(FULL)) vi.stubEnv(key, value);
    expect(readImpressum()).toEqual({
      ok: true,
      details: {
        name: "Erika Mustermann",
        street: "Musterstraße 1",
        postalCity: "10115 Berlin",
        email: "erika@example.test",
      },
    });
  });

  it("leaves the street out when it isn't set", () => {
    for (const [key, value] of Object.entries(FULL)) vi.stubEnv(key, value);
    vi.stubEnv("IMPRESSUM_STREET", "");
    expect(readImpressum()).toEqual({
      ok: true,
      details: {
        name: "Erika Mustermann",
        postalCity: "10115 Berlin",
        email: "erika@example.test",
      },
    });
  });

  it("refuses a production deploy without them", () => {
    for (const key of Object.keys(FULL)) vi.stubEnv(key, "");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(() => readImpressum()).toThrow(/Impressum is incomplete/);
  });
});
