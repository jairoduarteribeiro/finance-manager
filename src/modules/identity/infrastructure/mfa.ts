import { createHmac, timingSafeEqual } from "node:crypto";

import { database } from "@/shared/infrastructure/database";
import {
  MINUTE,
  normalizePassword,
  SESSION_MAX,
  validPassword,
} from "../domain/policy";
import { credential, revokeCredentials } from "./account-store";
import { digestCode, verifyPassword } from "./credentials";
import { generateRecoveryCodes, replaceRecoveryCodes } from "./recovery";
import { lockAccount, lockedAccess } from "./sessions";
import type { SessionAccess } from "../application/access";

export { hasVerifiedTwoFactor, issueRecoveryCodes } from "./recovery";

const CHALLENGE_MINUTES = 5;
const CHALLENGE_DURATION = CHALLENGE_MINUTES * MINUTE;

type Proof = { userId: string; version: number };
export const challengeSeconds = 300;

function signature(payload: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required");
  return createHmac("sha256", secret)
    .update("finance-mfa:")
    .update(payload)
    .digest();
}

export function signChallenge(proof: Proof) {
  const payload = `${proof.userId}:${String(proof.version)}:${String(Date.now() + CHALLENGE_DURATION)}`;
  return `${payload}:${signature(payload).toString("base64url")}`;
}

// eslint-disable-next-line complexity -- Validate every component of the signed challenge before accepting it.
export function readChallenge(value: string | undefined): Proof | null {
  const [userId, version, expiry, digest] = value?.split(":") ?? [];
  if (!userId || !version || !expiry || !digest || Number(expiry) <= Date.now())
    return null;
  const expected = signature(`${userId}:${version}:${expiry}`);
  const actual = Buffer.from(digest, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return null;
  return { userId, version: Number(version) };
}

function completionData(enrollment: boolean, now: Date) {
  if (!enrollment) return { mfaVerifiedAt: now };
  return {
    mfaVerifiedAt: now,
    mfaRecoveryUntil: null,
    expiresAt: new Date(now.getTime() + SESSION_MAX),
  };
}

export async function completeMfa(input: {
  access: SessionAccess;
  token: string;
  enrollment: boolean;
}) {
  const { access, token, enrollment } = input;
  const codes = enrollment ? generateRecoveryCodes() : [];
  const sessionData = completionData(enrollment, new Date());
  await database().$transaction(async (store) => {
    await lockAccount(store, access.userId);
    const user = await store.user.findUniqueOrThrow({
      where: { id: access.userId },
    });
    if (
      user.accessProfile !== "admin" ||
      !user.twoFactorEnabled ||
      user.credentialVersion !== access.credentialVersion
    )
      throw new Error("Access changed. Sign in again.");
    await store.session.update({ where: { token }, data: sessionData });
    if (enrollment) {
      await replaceRecoveryCodes(store, {
        userId: user.id,
        codes,
        kind: "mfa.enrolled",
      });
    }
  });
  return codes;
}

// eslint-disable-next-line max-lines-per-function -- Consume recovery proof and invalidate the former factor atomically.
export async function recoverFactor(input: {
  username: string;
  password: string;
  code: string;
}): Promise<{ userId: string; credentialVersion: number } | null> {
  if (!/^[\w-]{32}$/.test(input.code)) return null;
  const user = await database().user.findUnique({
    where: { username: input.username },
  });
  if (
    !user ||
    user.accessProfile !== "admin" ||
    !user.twoFactorEnabled ||
    user.temporaryPasswordUntil
  )
    return null;
  if (!(await passwordMatches(user.id, input.password))) return null;
  return database().$transaction(async (store) => {
    await lockAccount(store, user.id);
    const current = await store.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    if (
      current.credentialVersion !== user.credentialVersion ||
      !current.twoFactorEnabled
    )
      return null;
    const consumed = await store.recoveryCode.deleteMany({
      where: { userId: user.id, digest: digestCode(input.code) },
    });
    if (!consumed.count) return null;
    await store.twoFactor.deleteMany({ where: { userId: user.id } });
    // Keep twoFactorEnabled true so other browsers cannot sign in with password alone;
    // remaining recovery codes stay valid until a replacement factor is confirmed.
    const updated = await store.user.update({
      where: { id: user.id },
      data: { credentialVersion: { increment: 1 } },
    });
    await revokeCredentials(store, user.id);
    await store.auditEvent.create({
      data: { kind: "mfa.recovered", actorId: user.id },
    });
    return { userId: user.id, credentialVersion: updated.credentialVersion };
  });
}

export async function enrollmentAllowed(actor: SessionAccess) {
  return database().$transaction(async (store) => {
    const access = await lockedAccess(store, actor);
    if (
      !access ||
      access.accessProfile !== "admin" ||
      access.temporaryPasswordUntil
    )
      return false;
    if (!access.twoFactorEnabled) return true;
    if (!access.mfaRecoveryUntil || access.mfaRecoveryUntil <= new Date())
      return false;
    const verified = await store.twoFactor.findFirst({
      where: { userId: access.userId, verified: true },
      select: { id: true },
    });
    return !verified;
  });
}

async function passwordMatches(userId: string, input: string) {
  const password = normalizePassword(input);
  if (!validPassword(password)) return false;
  const account = await credential(database(), userId);
  return Boolean(
    account?.password && (await verifyPassword(account.password, password)),
  );
}
