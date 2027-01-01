import { describe, expect, it } from "vitest";
import {
  evaluatePassword,
  evaluateUsername,
} from "@/modules/identity/application/rules";

describe("password checklist evaluation", () => {
  it("tracks required criteria and optional variety tips independently", () => {
    expect(evaluatePassword("short", "")).toEqual({
      length: 5,
      hasMinLength: false,
      withinMaxLength: true,
      matches: false,
      hasUppercase: false,
      hasLowercase: true,
      hasDigit: false,
      hasSymbol: false,
    });

    expect(
      evaluatePassword(
        "frase senha longa e segura",
        "frase senha longa e segura",
      ),
    ).toEqual({
      length: 26,
      hasMinLength: true,
      withinMaxLength: true,
      matches: true,
      hasUppercase: false,
      hasLowercase: true,
      hasDigit: false,
      hasSymbol: false,
    });

    expect(evaluatePassword("Ab1!" + "a".repeat(125), "other")).toEqual({
      length: 129,
      hasMinLength: true,
      withinMaxLength: false,
      matches: false,
      hasUppercase: true,
      hasLowercase: true,
      hasDigit: true,
      hasSymbol: true,
    });
  });

  it("normalizes Unicode combining marks before counting", () => {
    const result = evaluatePassword("Cafe\u0301 com leite!", "Café com leite!");
    expect(result.length).toBe(15);
    expect(result.hasMinLength).toBe(true);
    expect(result.matches).toBe(true);
  });
});

describe("username checklist evaluation", () => {
  it("normalizes and checks length and ASCII letters", () => {
    expect(evaluateUsername("  MariaSilva ")).toEqual({
      normalized: "mariasilva",
      length: 10,
      hasValidLength: true,
      lettersOnly: true,
    });
    expect(evaluateUsername("maria123")).toEqual({
      normalized: "maria123",
      length: 8,
      hasValidLength: true,
      lettersOnly: false,
    });
    expect(evaluateUsername("abc")).toEqual({
      normalized: "abc",
      length: 3,
      hasValidLength: false,
      lettersOnly: true,
    });
  });
});
