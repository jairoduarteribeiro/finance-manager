import {
  MAX_PASSWORD,
  MAX_USERNAME,
  MIN_PASSWORD,
  MIN_USERNAME,
  normalizePassword,
  normalizeTotpCode,
  passwordLength,
} from "../domain/policy";

export {
  MAX_PASSWORD,
  MAX_USERNAME,
  MIN_PASSWORD,
  MIN_USERNAME,
  normalizeTotpCode,
};

const UPPERCASE = /\p{Lu}/u;
const LOWERCASE = /\p{Ll}/u;
const DIGIT = /\d/;
const SYMBOL = /[^\p{L}\p{N}\s]/u;
const USERNAME_LETTERS = /^[a-z]+$/;

export function evaluatePassword(password: string, confirmation: string) {
  const normalized = normalizePassword(password);
  const normalizedConfirmation = normalizePassword(confirmation);
  const length = passwordLength(normalized);
  return {
    length,
    hasMinLength: length >= MIN_PASSWORD,
    withinMaxLength: length <= MAX_PASSWORD,
    matches:
      normalizedConfirmation.length > 0 &&
      normalized === normalizedConfirmation,
    hasUppercase: UPPERCASE.test(normalized),
    hasLowercase: LOWERCASE.test(normalized),
    hasDigit: DIGIT.test(normalized),
    hasSymbol: SYMBOL.test(normalized),
  };
}

export function evaluateUsername(value: string) {
  const normalized = value.trim().toLowerCase();
  const length = normalized.length;
  return {
    normalized,
    length,
    hasValidLength: length >= MIN_USERNAME && length <= MAX_USERNAME,
    lettersOnly: length > 0 && USERNAME_LETTERS.test(normalized),
  };
}
