import { database } from "@/shared/infrastructure/database";

import { destinationWithReason, identityPaths } from "../application/access";
import { normalizePassword, validPassword } from "../domain/policy";
import { auth, withCredentialVersion } from "./auth";
import { attempt, clearAttempts, recordFailure } from "./attempts";
import { signChallenge } from "./mfa";

export async function postLoginDestination(username: string) {
  const now = new Date();
  const user = await database().user.findUnique({
    where: { username: username.trim().toLowerCase() },
  });
  if (!user) return identityPaths.signIn;
  return destinationWithReason(
    {
      sessionId: "",
      userId: user.id,
      credentialVersion: user.credentialVersion,
      name: user.name,
      accessProfile: user.accessProfile === "admin" ? "admin" : "user",
      createdAt: now,
      lastActivityAt: now,
      temporaryPasswordUntil: user.temporaryPasswordUntil,
      twoFactorEnabled: user.twoFactorEnabled,
      mfaVerifiedAt: null,
      mfaRecoveryUntil: null,
      recoveryCodeCount: 0,
    },
    now,
  );
}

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
  if (user?.temporaryPasswordUntil && user.temporaryPasswordUntil <= new Date())
    return null;
  const result = await withCredentialVersion(
    user?.credentialVersion ?? -1,
    () =>
      auth().signInUsername({
        body: { username: input.name, password: input.password },
        headers: input.headers,
      }),
  );
  if (!user) return null;
  await clearAttempts("login", input.name);
  return {
    proof:
      "twoFactorRedirect" in result
        ? signChallenge({ userId: user.id, version: user.credentialVersion })
        : null,
  };
}
