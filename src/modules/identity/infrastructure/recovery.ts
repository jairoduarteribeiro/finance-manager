import { database } from "@/shared/infrastructure/database";
import type { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import { SESSION_MAX } from "../domain/policy";
import {
  canIssueRecoveryCodes,
  type SessionAccess,
} from "../application/access";
import { IdentityError } from "../application/error";
import { digestCode, temporaryPassword } from "./credentials";
import { lockedAccess } from "./sessions";

export const RECOVERY_CODES = 8;

type Transaction = Prisma.TransactionClient;

export function generateRecoveryCodes() {
  return Array.from({ length: RECOVERY_CODES }, temporaryPassword);
}

export async function replaceRecoveryCodes(
  store: Transaction,
  input: { userId: string; codes: string[]; kind: string },
) {
  await store.recoveryCode.deleteMany({ where: { userId: input.userId } });
  await store.recoveryCode.createMany({
    data: input.codes.map((code) => ({
      digest: digestCode(code),
      userId: input.userId,
    })),
  });
  await store.auditEvent.create({
    data: { kind: input.kind, actorId: input.userId },
  });
}

export async function hasVerifiedTwoFactor(userId: string) {
  return Boolean(
    await database().twoFactor.findFirst({
      where: { userId, verified: true },
      select: { id: true },
    }),
  );
}

async function isResumingRecovery(
  store: Transaction,
  access: SessionAccess,
  now: Date,
) {
  if (
    access.accessProfile !== "admin" ||
    access.temporaryPasswordUntil ||
    !access.mfaRecoveryUntil ||
    access.mfaRecoveryUntil <= now
  ) {
    return false;
  }
  return Boolean(
    await store.twoFactor.findFirst({
      where: { userId: access.userId, verified: true },
      select: { id: true },
    }),
  );
}

export async function issueRecoveryCodes(input: {
  access: SessionAccess;
  token: string;
}) {
  const codes = generateRecoveryCodes();
  const now = new Date();
  await database().$transaction(async (store) => {
    const access = await lockedAccess(store, input.access);
    if (!access) throw new IdentityError("secondFactorRequired");
    const resumingRecovery = await isResumingRecovery(store, access, now);
    if (!resumingRecovery && !canIssueRecoveryCodes(access, now)) {
      throw new IdentityError("secondFactorRequired");
    }
    if (resumingRecovery) {
      await store.session.update({
        where: { token: input.token },
        data: {
          mfaVerifiedAt: now,
          mfaRecoveryUntil: null,
          expiresAt: new Date(now.getTime() + SESSION_MAX),
        },
      });
    }
    const initial = resumingRecovery || access.recoveryCodeCount === 0;
    const kind = initial ? "mfa.enrolled" : "mfa.recovery_codes_regenerated";
    await replaceRecoveryCodes(store, { userId: access.userId, codes, kind });
  });
  return codes;
}
