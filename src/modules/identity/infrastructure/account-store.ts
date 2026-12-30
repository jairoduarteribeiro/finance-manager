import { IdentityError } from "../application/error";
import { randomUUID } from "node:crypto";

import { database } from "@/shared/infrastructure/database";
import type { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import { freshAdministrator } from "../application/access";
import type { AccountWriter } from "../application/provision";
import { hashPassword, verifyPassword } from "./credentials";
import { lockAccount, lockedAccess } from "./sessions";

type Transaction = Prisma.TransactionClient;

export async function insertAccount(
  store: Transaction,
  input: {
    details: { name: string; email: string; username: string };
    role: "admin" | "user";
    secret: { hash: string; expiresAt: Date };
  },
) {
  const userId = randomUUID();
  await store.user.create({
    data: {
      ...input.details,
      id: userId,
      role: input.role,
      temporaryPasswordUntil: input.secret.expiresAt,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: input.secret.hash,
        },
      },
    },
  });
  return userId;
}

export async function revokeCredentials(store: Transaction, userId: string) {
  await store.session.deleteMany({ where: { userId } });
  await store.verification.deleteMany({ where: { value: userId } });
}

async function requireAdministrator(
  store: Transaction,
  actor: Parameters<AccountWriter["reset"]>[2],
) {
  const access = await lockedAccess(store, actor);
  if (!access || !freshAdministrator(access, new Date())) {
    throw new IdentityError("Confirme o segundo fator para continuar.");
  }
}

export const accountWriter: AccountWriter = {
  async create(details, secret, actor) {
    await database().$transaction(async (store) => {
      await requireAdministrator(store, actor);
      const subjectId = await insertAccount(store, {
        details,
        secret,
        role: "user",
      });
      await store.auditEvent.create({
        data: { kind: "account.created", actorId: actor.userId, subjectId },
      });
    });
  },
  async reset(userId, secret, actor) {
    await database().$transaction(async (store) => {
      await requireAdministrator(store, actor);
      await lockAccount(store, userId);
      const updated = await store.user.updateMany({
        where: { id: userId, role: "user" },
        data: {
          temporaryPasswordUntil: secret.expiresAt,
          credentialVersion: { increment: 1 },
        },
      });
      if (!updated.count)
        throw new IdentityError("Conta de usuário não encontrada.");
      await setCredential(store, userId, secret.hash);
      await revokeCredentials(store, userId);
      await store.auditEvent.create({
        data: {
          kind: "password.reset",
          actorId: actor.userId,
          subjectId: userId,
        },
      });
    });
  },
  async change(input) {
    const existing = await credential(database(), input.actor.userId);
    if (
      !existing?.password ||
      !(await verifyPassword(existing.password, input.current))
    )
      return false;
    const digest = await hashPassword(input.replacement);
    return database().$transaction(async (store) =>
      changeCredential(store, input.actor, {
        previous: existing.password,
        digest,
      }),
    );
  },
};

export function credential(store: Transaction, userId: string) {
  return store.account.findUnique({
    where: {
      providerId_accountId: { accountId: userId, providerId: "credential" },
    },
  });
}

export async function setCredential(
  store: Transaction,
  userId: string,
  password: string,
) {
  await store.account.update({
    where: {
      providerId_accountId: { accountId: userId, providerId: "credential" },
    },
    data: { password },
  });
}

async function changeCredential(
  store: Transaction,
  actor: Parameters<AccountWriter["reset"]>[2],
  update: { previous: string | null; digest: string },
) {
  const access = await lockedAccess(store, actor);
  const now = new Date();
  if (!access || !canChange(access, now)) return false;
  if ((await credential(store, actor.userId))?.password !== update.previous)
    return false;
  const { credentialVersion } = await store.user.update({
    where: { id: actor.userId },
    data: { temporaryPasswordUntil: null, credentialVersion: { increment: 1 } },
  });
  await setCredential(store, actor.userId, update.digest);
  await store.session.deleteMany({
    where: { userId: actor.userId, id: { not: actor.sessionId } },
  });
  await store.verification.deleteMany({ where: { value: actor.userId } });
  await store.session.update({
    where: { id: actor.sessionId },
    data: { credentialVersion },
  });
  await store.auditEvent.create({
    data: { kind: "password.changed", actorId: actor.userId },
  });
  return true;
}

function canChange(access: Parameters<AccountWriter["reset"]>[2], now: Date) {
  if (access.temporaryPasswordUntil) {
    return (
      access.temporaryPasswordUntil > now &&
      (!access.twoFactorEnabled || Boolean(access.mfaVerifiedAt))
    );
  }
  return access.role === "user" || freshAdministrator(access, now);
}
