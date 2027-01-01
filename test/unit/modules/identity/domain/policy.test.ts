import { describe, expect, it } from "vitest";
import {
  accountDetails,
  normalizePassword,
  normalizeTotpCode,
  validateAccountDetails,
  validPassword,
  validTotpCode,
} from "@/modules/identity/domain/policy";

const valid = {
  username: "  TestUser ",
  name: "  Ana Silva ",
  email: " ANA@EXAMPLE.TEST ",
};

describe("account details", () => {
  it("normalizes username, name, and email", () => {
    expect(accountDetails(valid)).toEqual({
      username: "testuser",
      name: "Ana Silva",
      email: "ana@example.test",
    });
    expect(validateAccountDetails(valid)).toEqual({
      ok: true,
      value: {
        username: "testuser",
        name: "Ana Silva",
        email: "ana@example.test",
      },
    });
  });

  it.each([
    [{ name: "  " }, "invalidName"],
    [{ name: "a".repeat(101) }, "invalidName"],
    [{ username: "ab" }, "invalidUsername"],
    [{ username: "a".repeat(21) }, "invalidUsername"],
    [{ username: "testuser1" }, "invalidUsername"],
    [{ email: "ana@example" }, "invalidEmail"],
    [{ email: `${"a".repeat(254)}@example.test` }, "invalidEmail"],
  ])("reports specific error for invalid details %j", (overrides, error) => {
    expect(validateAccountDetails({ ...valid, ...overrides })).toEqual({
      ok: false,
      error,
    });
    expect(accountDetails({ ...valid, ...overrides })).toBeNull();
  });
});

describe("password policy", () => {
  it("normalizes equivalent Unicode passwords without trimming spaces", () => {
    expect(normalizePassword("  Cafe\u0301  ")).toBe("  Café  ");
  });

  it.each([
    [14, false],
    [15, true],
    [128, true],
    [129, false],
  ])("counts %d Unicode code points", (length, expected) => {
    expect(validPassword("🔐".repeat(length))).toBe(expected);
  });
});

describe("TOTP normalization", () => {
  it("strips spaces and hyphens and validates six digits", () => {
    expect(normalizeTotpCode("123 456")).toBe("123456");
    expect(normalizeTotpCode("123-456")).toBe("123456");
    expect(validTotpCode(normalizeTotpCode("123 456"))).toBe(true);
    expect(validTotpCode("12345")).toBe(false);
    expect(validTotpCode("12345a")).toBe(false);
  });
});
