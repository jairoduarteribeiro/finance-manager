export const MIN_PASSWORD = 15;
export const MAX_PASSWORD = 128;
export const MIN_USERNAME = 8;
export const MAX_USERNAME = 20;
const MAX_EMAIL = 254;
const MAX_NAME = 100;
const USERNAME = /^[a-z]{8,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOTP = /^\d{6}$/;

export type AccountFieldError =
  "invalidName" | "invalidUsername" | "invalidEmail";

export type AccountDetails = {
  username: string;
  name: string;
  email: string;
};

export function validateAccountDetails(input: {
  username: string;
  name: string;
  email: string;
}):
  | { ok: true; value: AccountDetails }
  | { ok: false; error: AccountFieldError } {
  const name = input.name.trim();
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  if (!name || name.length > MAX_NAME)
    return { ok: false, error: "invalidName" };
  if (!USERNAME.test(username)) return { ok: false, error: "invalidUsername" };
  if (email.length > MAX_EMAIL || !EMAIL.test(email))
    return { ok: false, error: "invalidEmail" };
  return { ok: true, value: { username, name, email } };
}

export function accountDetails(input: {
  username: string;
  name: string;
  email: string;
}) {
  const result = validateAccountDetails(input);
  return result.ok ? result.value : null;
}

export function normalizePassword(password: string) {
  return password.normalize("NFC");
}

export function passwordLength(password: string) {
  return Array.from(password).length;
}

export function validPassword(password: string) {
  const length = passwordLength(password);
  return length >= MIN_PASSWORD && length <= MAX_PASSWORD;
}

export function normalizeTotpCode(code: string) {
  return code.replace(/[\s-]+/g, "");
}

export function validTotpCode(code: string) {
  return TOTP.test(code);
}

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const SESSION_HOURS = 8;
const ADMIN_IDLE_MINUTES = 15;
const USER_IDLE_MINUTES = 30;
const FRESH_MINUTES = 5;
const AUDIT_DAYS = 90;

export const SECOND = 1_000;
export const MINUTE = SECONDS_PER_MINUTE * SECOND;
export const HOUR = MINUTES_PER_HOUR * MINUTE;
export const DAY = HOURS_PER_DAY * HOUR;
export const SESSION_MAX = SESSION_HOURS * HOUR;
export const ADMIN_IDLE = ADMIN_IDLE_MINUTES * MINUTE;
export const USER_IDLE = USER_IDLE_MINUTES * MINUTE;
export const ADMIN_FRESH = FRESH_MINUTES * MINUTE;
export const AUDIT_RETENTION = AUDIT_DAYS * DAY;
