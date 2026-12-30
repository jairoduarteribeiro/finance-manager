import { createHmac, timingSafeEqual } from "node:crypto";

import { database } from "@/shared/infrastructure/database";
import { MINUTE, normalizePassword, validPassword } from "../domain/policy";
import { credential, revokeCredentials } from "./account-store";
import { digestCode, temporaryPassword, verifyPassword } from "./credentials";
import { lockAccount, lockedAccess } from "./sessions";
import type { Access } from "../application/access";

const RECOVERY_CODES = 8;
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

// eslint-disable-next-line max-lines-per-function -- Factor proof and recovery codes are recorded together.
export async function completeMfa(input: {
  access: Access;
  token: string;
  enrollment: boolean;
}) {
  const { access, token, enrollment } = input;
  const codes = enrollment
    ? Array.from({ length: RECOVERY_CODES }, temporaryPassword)
    : [];
  await database().$transaction(async (store) => {
    await lockAccount(store, access.userId);
    const user = await store.user.findUniqueOrThrow({
      where: { id: access.userId },
    });
    if (
      user.role !== "admin" ||
      !user.twoFactorEnabled ||
      user.credentialVersion !== access.credentialVersion
    ) {
      throw new Error("O acesso mudou. Entre novamente.");
    }
    await store.session.update({
      where: { token },
      data: { mfaVerifiedAt: new Date() },
    });
    if (!enrollment) return;
    await store.recoveryCode.deleteMany({ where: { userId: user.id } });
    await store.recoveryCode.createMany({
      data: codes.map((code) => ({
        digest: digestCode(code),
        userId: user.id,
      })),
    });
    await store.auditEvent.create({
      data: { kind: "mfa.enrolled", actorId: user.id },
    });
  });
  return codes;
}

// eslint-disable-next-line max-lines-per-function -- Consume recovery proof and invalidate the former factor atomically.
export async function recoverFactor(input: {
  username: string;
  password: string;
  code: string;
}) {
  if (!/^[\w-]{32}$/.test(input.code)) return false;
  const user = await database().user.findUnique({
    where: { username: input.username },
  });
  if (
    !user ||
    user.role !== "admin" ||
    !user.twoFactorEnabled ||
    user.temporaryPasswordUntil
  )
    return false;
  if (!(await passwordMatches(user.id, input.password))) return false;
  return database().$transaction(async (store) => {
    await lockAccount(store, user.id);
    const current = await store.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    if (current.credentialVersion !== user.credentialVersion) return false;
    const consumed = await store.recoveryCode.deleteMany({
      where: { userId: user.id, digest: digestCode(input.code) },
    });
    if (!consumed.count) return false;
    await store.recoveryCode.deleteMany({ where: { userId: user.id } });
    await store.twoFactor.deleteMany({ where: { userId: user.id } });
    await store.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: false, credentialVersion: { increment: 1 } },
    });
    await revokeCredentials(store, user.id);
    await store.auditEvent.create({
      data: { kind: "mfa.recovered", actorId: user.id },
    });
    return true;
  });
}

export async function enrollmentAllowed(actor: Access) {
  return database().$transaction(async (store) => {
    const access = await lockedAccess(store, actor);
    return (
      access?.role === "admin" &&
      !access.temporaryPasswordUntil &&
      !access.twoFactorEnabled
    );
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
