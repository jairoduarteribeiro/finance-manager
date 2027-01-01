import { IdentityError, type IdentityErrorCode } from "./application/error";
import { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { database } from "@/shared/infrastructure/database";
import { destination, identityPaths } from "./application/access";
import { ProvisionAccounts } from "./application/provision";
import { ADMIN_IDLE } from "./domain/policy";
import { accountWriter } from "./infrastructure/account-store";
import { auth, createRecoverySession } from "./infrastructure/auth";
import {
  attempt,
  clearAttempts,
  recordFailure,
} from "./infrastructure/attempts";
import {
  compromised,
  hashPassword,
  temporaryPassword,
} from "./infrastructure/credentials";
import { login } from "./infrastructure/login";
import { challengeSeconds, recoverFactor } from "./infrastructure/mfa";
import { CHALLENGE_COOKIE } from "./infrastructure/mfa-next";
import { getAccess } from "./infrastructure/sessions";

export {
  destination,
  identityPaths,
  freshAdministrator,
  homePath,
  passwordChangeRedirect,
  safeMfaNextPath,
  verifyMfaPath,
} from "./application/access";
export { hasVerifiedTwoFactor } from "./infrastructure/mfa";
export {
  beginMfa,
  regenerateRecoveryCodes,
  verifyMfa,
} from "./infrastructure/mfa-next";

export function publicIdentityError(
  error: unknown,
): IdentityErrorCode | undefined {
  if (error instanceof IdentityError) return error.code;
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "duplicateAccount";
  }
  return undefined;
}
const provision = new ProvisionAccounts({
  writer: accountWriter,
  now: () => new Date(),
  temporaryPassword,
  hash: hashPassword,
  compromised,
});

export async function access() {
  return getAccess(await headers());
}

async function requireAccess() {
  const session = await access();
  if (!session) throw new IdentityError("signInRequired");
  return session;
}

export async function goToAccount(): Promise<never> {
  const session = await access();
  redirect(session ? destination(session, new Date()) : identityPaths.signIn);
}

export async function authenticate(username: string, password: string) {
  const result = await login({ username, password, headers: await headers() });
  if (!result) throw new IdentityError("signInFailed");
  const jar = await cookies();
  if (!result.proof) {
    jar.delete(CHALLENGE_COOKIE);
    return identityPaths.access;
  }
  jar.set(CHALLENGE_COOKIE, result.proof, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.BETTER_AUTH_URL?.startsWith("https://"),
    path: "/",
    maxAge: challengeSeconds,
  });
  return identityPaths.verifyMfa;
}

export async function signOut() {
  (await cookies()).delete(CHALLENGE_COOKIE);
  await auth().signOut({ headers: await headers() });
}

export async function recover(
  username: string,
  password: string,
  code: string,
) {
  const name = username.trim().toLowerCase();
  if (!(await attempt("recovery", name, await headers())))
    throw new IdentityError("signInFailed");
  const recovered = await recoverFactor({
    username: name,
    password,
    code: code.trim(),
  });
  if (!recovered) {
    await recordFailure("mfa.recovery_failed");
    throw new IdentityError("signInFailed");
  }
  await createRecoverySession({
    ...recovered,
    expiresAt: new Date(Date.now() + ADMIN_IDLE),
  });
  (await cookies()).delete(CHALLENGE_COOKIE);
  await clearAttempts("recovery", name);
}

export async function changePassword(
  current: string | null,
  replacement: string,
) {
  const actor = await requireAccess();
  if (!(await attempt("change", actor.userId, await headers())))
    throw new IdentityError("tryAgainLater");
  const isMandatory = actor.temporaryPasswordUntil !== null;
  await provision.change(actor, isMandatory ? null : current, replacement);
  await clearAttempts("change", actor.userId);
  const target = destination(
    { ...actor, temporaryPasswordUntil: null },
    new Date(),
  );
  if (isMandatory) return target;
  return `${target}?status=password-changed`;
}

export async function createAccount(input: {
  name: string;
  username: string;
  email: string;
}) {
  return provision.create(await requireAccess(), input);
}

export async function resetPassword(userId: string) {
  return provision.reset(await requireAccess(), userId);
}

export async function resetSecondFactor(userId: string) {
  return provision.resetMfa(await requireAccess(), userId);
}

export async function listAccounts() {
  const session = await access();
  if (!session || destination(session, new Date()) !== identityPaths.admin)
    redirect(identityPaths.access);
  return database().user.findMany({
    where: { accessProfile: "user" },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      temporaryPasswordUntil: true,
      twoFactorEnabled: true,
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export async function databaseReady() {
  auth();
  await database().user.findFirst({ select: { id: true } });
}
