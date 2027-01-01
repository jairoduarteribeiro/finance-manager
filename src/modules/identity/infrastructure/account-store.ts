import { randomUUID } from "node:crypto";

import { database } from "@/shared/infrastructure/database";
import type { Prisma } from "@/shared/infrastructure/generated/prisma/client";
import { freshAdministrator } from "../application/access";
import { IdentityError } from "../application/error";
import type { AccountWriter } from "../application/provision";
import {
  changeAccountPassword,
  credential,
  setCredential,
} from "./password-change";
import { lockAccount, lockedAccess } from "./sessions";

export { credential, setCredential };

type Transaction = Prisma.TransactionClient;

export async function insertAccount(
  store: Transaction,
  input: {
    details: { name: string; email: string; username: string };
    accessProfile: "admin" | "user";
    secret: { hash: string; expiresAt: Date };
  },
) {
  const userId = randomUUID();
  await store.user.create({
    data: {
      ...input.details,
      id: userId,
      accessProfile: input.accessProfile,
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
    throw new IdentityError("secondFactorRequired");
  }
}

async function clearUserMfa(store: Transaction, userId: string) {
  await store.twoFactor.deleteMany({ where: { userId } });
  await store.recoveryCode.deleteMany({ where: { userId } });
}

async function applyUserReset(
  store: Transaction,
  input: {
    actor: Parameters<AccountWriter["reset"]>[2];
    userId: string;
    secret: Parameters<AccountWriter["reset"]>[1];
    clearMfa: boolean;
  },
) {
  await requireAdministrator(store, input.actor);
  await lockAccount(store, input.userId);
  const data = {
    temporaryPasswordUntil: input.secret.expiresAt,
    credentialVersion: { increment: 1 },
    ...(input.clearMfa ? { twoFactorEnabled: false } : {}),
  };
  const updated = await store.user.updateMany({
    where: { id: input.userId, accessProfile: "user" },
    data,
  });
  if (!updated.count) throw new IdentityError("accountNotFound");
  if (input.clearMfa) await clearUserMfa(store, input.userId);
  await setCredential(store, input.userId, input.secret.hash);
  await revokeCredentials(store, input.userId);
  const kind = input.clearMfa ? "mfa.reset" : "password.reset";
  await store.auditEvent.create({
    data: { kind, actorId: input.actor.userId, subjectId: input.userId },
  });
}

export const accountWriter: AccountWriter = {
  async create(details, secret, actor) {
    await database().$transaction(async (store) => {
      await requireAdministrator(store, actor);
      const subjectId = await insertAccount(store, {
        details,
        secret,
        accessProfile: "user",
      });
      await store.auditEvent.create({
        data: { kind: "account.created", actorId: actor.userId, subjectId },
      });
    });
  },
  async reset(userId, secret, actor) {
    await database().$transaction((store) =>
      applyUserReset(store, { actor, userId, secret, clearMfa: false }),
    );
  },
  async resetMfa(userId, secret, actor) {
    await database().$transaction((store) =>
      applyUserReset(store, { actor, userId, secret, clearMfa: true }),
    );
  },
  change: changeAccountPassword,
};
