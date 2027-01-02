import { IdentityError, type IdentityErrorCode } from "./application/error";
import { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { database } from "@/shared/infrastructure/database";
import {
  destination,
  destinationWithReason,
  identityPaths,
  signInReasonPath,
  type SessionAccess,
} from "./application/access";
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
import { login, postLoginDestination } from "./infrastructure/login";
import { challengeSeconds, recoverFactor } from "./infrastructure/mfa";
import {
  beginMfa,
  CHALLENGE_COOKIE,
  hasActiveChallenge as checkActiveChallenge,
  regenerateRecoveryCodes,
  verifyMfa,
} from "./infrastructure/mfa-next";
import { getAccess, getAccessState } from "./infrastructure/sessions";

export {
  canIssueRecoveryCodes,
  destination,
  destinationWithReason,
  identityPaths,
  freshAdministrator,
  freshFactor,
  homePath,
  passwordChangeRedirect,
  recentVerificationExpiresAt,
  safeMfaNextPath,
  signInReason,
  signInReasonPath,
  verifyMfaPath,
} from "./application/access";
export { hasVerifiedTwoFactor } from "./infrastructure/mfa";
export { beginMfa, regenerateRecoveryCodes, verifyMfa };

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

export async function accessFromCookies() {
  const jar = await cookies();
  return getAccess(new Headers({ cookie: jar.toString() }));
}

export async function hasActiveChallenge() {
  await connection();
  return checkActiveChallenge();
}

export async function accessState() {
  return getAccessState(await headers());
}

async function requireAccess() {
  const session = await access();
  if (!session) throw new IdentityError("signInRequired");
  return session;
}

export async function resolveAccessTarget() {
  const state = await accessState();
  if (state.kind === "active") {
    return destinationWithReason(state.access, new Date());
  }
  if (state.kind === "expired") {
    return signInReasonPath(state.reason);
  }
  return identityPaths.signIn;
}

export async function authenticate(username: string, password: string) {
  const result = await login({ username, password, headers: await headers() });
  if (!result) throw new IdentityError("signInFailed");
  const jar = await cookies();
  if (!result.proof) {
    jar.delete(CHALLENGE_COOKIE);
    return postLoginDestination(username);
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
    throw new IdentityError("recoveryFailed");
  const recovered = await recoverFactor({
    username: name,
    password,
    code: code.trim(),
  });
  if (!recovered) {
    await recordFailure("mfa.recovery_failed");
    throw new IdentityError("recoveryFailed");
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

export async function listAccounts(existingSession?: SessionAccess | null) {
  const session = existingSession ?? (await access());
  if (!session) redirect(identityPaths.signIn);
  const target = destinationWithReason(session, new Date());
  if (target !== identityPaths.admin) redirect(target);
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
