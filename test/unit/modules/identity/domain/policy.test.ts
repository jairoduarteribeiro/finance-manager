import { describe, expect, it } from "vitest";
import {
  accountDetails,
  normalizePassword,
  validPassword,
} from "@/modules/identity/domain/policy";

const valid = {
  username: "testuser",
  name: "  Ana Silva ",
  email: " ANA@EXAMPLE.TEST ",
};

describe("account details", () => {
  it("normalizes the contact fields and keeps the login identifier", () => {
    expect(accountDetails(valid)).toEqual({
      username: "testuser",
      name: "Ana Silva",
      email: "ana@example.test",
    });
  });

  it.each([
    { username: "ab" },
    { username: "a".repeat(21) },
    { username: "TestUser" },
    { username: "testuser1" },
    { name: "  " },
    { name: "a".repeat(101) },
    { email: "ana@example" },
    { email: `${"a".repeat(254)}@example.test` },
  ])("rejects invalid details %j", (overrides) => {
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
