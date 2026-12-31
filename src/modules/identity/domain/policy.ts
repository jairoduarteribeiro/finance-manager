const MIN_PASSWORD = 15;
const MAX_PASSWORD = 128;
const MAX_EMAIL = 254;
const MAX_NAME = 100;
const USERNAME = /^[a-z]{8,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function accountDetails(input: {
  username: string;
  name: string;
  email: string;
}) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!USERNAME.test(input.username)) return null;
  if (!name || name.length > MAX_NAME) return null;
  if (email.length > MAX_EMAIL || !EMAIL.test(email)) return null;
  return { username: input.username, name, email };
}

export function normalizePassword(password: string) {
  return password.normalize("NFC");
}

export function validPassword(password: string) {
  const length = Array.from(password).length;
  return length >= MIN_PASSWORD && length <= MAX_PASSWORD;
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
