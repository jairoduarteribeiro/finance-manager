import { IdentityError } from "../application/error";
import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";

const RANDOM_BYTES = 24;
const PREFIX_LENGTH = 5;
const BREACH_TIMEOUT = 4_000;
const CHECK_PWNED = "https://api.pwnedpasswords.com/range/";

export const temporaryPassword = () =>
  randomBytes(RANDOM_BYTES).toString("base64url");
export const hashPassword = (password: string) => hash(password);
export const verifyPassword = (digest: string, password: string) =>
  verify(digest, password);
export const digestCode = (code: string) =>
  createHash("sha256").update(code).digest("hex");

export async function compromised(password: string) {
  const digest = createHash("sha1")
    .update(password)
    .digest("hex")
    .toUpperCase();
  try {
    const response = await fetch(CHECK_PWNED + digest.slice(0, PREFIX_LENGTH), {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(BREACH_TIMEOUT),
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Breach lookup failed");
    const suffix = digest.slice(PREFIX_LENGTH);
    const entries = (await response.text()).trim().split(/\r?\n/);
    if (!entries.every((line) => /^[\dA-F]{35}:\d+$/.test(line)))
      throw new Error("Invalid breach response");
    return entries.some(
      (line) => line.startsWith(suffix + ":") && line !== suffix + ":0",
    );
  } catch {
    throw new IdentityError(
      "A verificação de senha está indisponível. Tente novamente em instantes.",
    );
  }
}
