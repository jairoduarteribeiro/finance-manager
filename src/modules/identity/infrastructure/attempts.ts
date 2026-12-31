import { createHmac } from "node:crypto";

import { database } from "@/shared/infrastructure/database";
import { AUDIT_RETENTION, MINUTE, SECOND } from "../domain/policy";

const ACCOUNT_WINDOW_MINUTES = 15;
const WINDOW = ACCOUNT_WINDOW_MINUTES * MINUTE;
const ACCOUNT_ATTEMPTS = 5;
const IP_ATTEMPTS = 30;
const IP_WINDOW = MINUTE;

function key(value: string) {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "")
    .update(value)
    .digest("hex");
}

async function claim(identifier: string, limit: number, window: number) {
  const now = new Date();
  const expires = new Date(now.getTime() + window);
  const rows = await database().$queryRaw<{ count: number }[]>`
    INSERT INTO "Attempt" ("key", "count", "nextAllowedAt", "expiresAt")
    VALUES (${key(identifier)}, 1, ${now}, ${expires})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "Attempt"."expiresAt" <= ${now} THEN 1 ELSE "Attempt"."count" + 1 END,
      "expiresAt" = CASE WHEN "Attempt"."expiresAt" <= ${now} THEN ${expires} ELSE "Attempt"."expiresAt" END,
      "nextAllowedAt" = CASE
        WHEN "Attempt"."expiresAt" <= ${now} OR "Attempt"."count" + 1 < ${limit} THEN ${now}
        ELSE ${now}::timestamp + LEAST(${window}, 1000 * power(2, LEAST(10, "Attempt"."count" + 1 - ${limit}))) * interval '1 millisecond'
      END
    WHERE "Attempt"."nextAllowedAt" <= ${now} OR "Attempt"."expiresAt" <= ${now}
    RETURNING "count"`;
  return rows.length > 0;
}

export async function attempt(type: string, subject: string, headers: Headers) {
  const ip =
    headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
  if (!(await claim(`ip:${type}:${ip}`, IP_ATTEMPTS, IP_WINDOW))) return false;
  return claim(`account:${type}:${subject}`, ACCOUNT_ATTEMPTS, WINDOW);
}

export async function clearAttempts(type: string, subject: string) {
  await database().attempt.deleteMany({
    where: { key: key(`account:${type}:${subject}`) },
  });
}

export async function recordFailure(kind: string) {
  await database().auditEvent.create({ data: { kind, success: false } });
}

export async function pruneSecurityData() {
  const now = new Date();
  await database().$transaction([
    database().attempt.deleteMany({ where: { expiresAt: { lt: now } } }),
    database().verification.deleteMany({ where: { expiresAt: { lt: now } } }),
    database().session.deleteMany({ where: { expiresAt: { lt: now } } }),
    database().auditEvent.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - AUDIT_RETENTION) } },
    }),
  ]);
}

const PROOF_SECONDS = 90;
const PROOF_WINDOW = PROOF_SECONDS * SECOND;
const MFA_LOCK_SECONDS = 30;
const MFA_LOCK_WINDOW = MFA_LOCK_SECONDS * SECOND;

export async function recordTotp(userId: string, code: string) {
  const now = new Date();
  const expires = new Date(now.getTime() + PROOF_WINDOW);
  const rows = await database().$queryRaw<{ key: string }[]>`
    INSERT INTO "Attempt" ("key", "count", "nextAllowedAt", "expiresAt")
    VALUES (${key(`totp-used:${userId}:${code}`)}, 1, ${expires}, ${expires})
    ON CONFLICT ("key") DO UPDATE SET "nextAllowedAt" = ${expires}, "expiresAt" = ${expires}
    WHERE "Attempt"."expiresAt" <= ${now} RETURNING "key"`;
  return rows.length > 0;
}

export async function withMfaLock<Result>(
  userId: string,
  work: () => Promise<Result>,
): Promise<{ acquired: false } | { acquired: true; value: Result }> {
  const lockKey = key(`mfa-lock:${userId}`);
  const now = new Date();
  const expires = new Date(now.getTime() + MFA_LOCK_WINDOW);
  const rows = await database().$queryRaw<{ expiresAt: Date }[]>`
    INSERT INTO "Attempt" ("key", "count", "nextAllowedAt", "expiresAt")
    VALUES (${lockKey}, 1, ${expires}, ${expires})
    ON CONFLICT ("key") DO UPDATE SET "nextAllowedAt" = ${expires}, "expiresAt" = ${expires}
    WHERE "Attempt"."expiresAt" <= ${now} RETURNING "expiresAt"`;
  if (!rows.length) return { acquired: false };
  const leaseUntil = rows[0].expiresAt;
  try {
    return { acquired: true, value: await work() };
  } finally {
    await database().attempt.deleteMany({
      where: { key: lockKey, expiresAt: leaseUntil },
    });
  }
}
