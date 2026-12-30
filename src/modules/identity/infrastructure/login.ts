import { database } from "@/shared/infrastructure/database";

import { normalizePassword, validPassword } from "../domain/policy";
import { auth, withCredentialVersion } from "./auth";
import { attempt, clearAttempts, recordFailure } from "./attempts";
import { signChallenge } from "./mfa";

export const LOGIN_ERROR =
  "Não foi possível entrar. Confira seus dados ou tente novamente mais tarde.";

export async function login(input: {
  username: string;
  password: string;
  headers: Headers;
}) {
  const name = input.username.trim().toLowerCase();
  const password = normalizePassword(input.password);
  if (!/^[a-z]{8,20}$/.test(name) || !validPassword(password)) return null;
  if (!(await attempt("login", name, input.headers))) return null;
  try {
    return await signIn({ name, password, headers: input.headers });
  } catch {
    await recordFailure("login.failed");
    return null;
  }
}

async function signIn(input: {
  name: string;
  password: string;
  headers: Headers;
}) {
  const user = await database().user.findUnique({
    where: { username: input.name },
  });
  const result = await withCredentialVersion(
    user?.credentialVersion ?? -1,
    () =>
      auth().signInUsername({
        body: { username: input.name, password: input.password },
        headers: input.headers,
      }),
  );
  if (
    !user ||
    (user.temporaryPasswordUntil && user.temporaryPasswordUntil <= new Date())
  )
    return null;
  await clearAttempts("login", input.name);
  return {
    proof:
      "twoFactorRedirect" in result
        ? signChallenge({ userId: user.id, version: user.credentialVersion })
        : null,
  };
}
