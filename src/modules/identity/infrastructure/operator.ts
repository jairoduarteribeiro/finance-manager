import { database } from "@/shared/infrastructure/database";
import { accountDetails, DAY } from "../domain/policy";
import {
  insertAccount,
  revokeCredentials,
  setCredential,
} from "./account-store";
import { hashPassword, temporaryPassword } from "./credentials";
import { lockAccount } from "./sessions";

async function issueTemporary() {
  const password = temporaryPassword();
  return {
    password,
    secret: {
      hash: await hashPassword(password),
      expiresAt: new Date(Date.now() + DAY),
    },
  };
}

export async function seedAdministrator(
  input: Parameters<typeof accountDetails>[0],
) {
  const details = accountDetails(input);
  if (!details) throw new Error("Provide a valid name, email, and username.");
  const { password, secret } = await issueTemporary();
  const created = await database().$transaction(async (store) => {
    await store.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext('finance-manager:seed-admin'))`;
    if (
      await store.user.findFirst({
        where: { accessProfile: "admin" },
        select: { id: true },
      })
    )
      return false;
    const subjectId = await insertAccount(store, {
      details,
      secret,
      accessProfile: "admin",
    });
    await store.auditEvent.create({
      data: { kind: "admin.seeded", subjectId },
    });
    return true;
  });
  return created ? password : null;
}

// eslint-disable-next-line max-lines-per-function -- The emergency credential update, revocation and audit are one transaction.
export async function recoverAdministrator(resetFactor: boolean) {
  const { password, secret } = await issueTemporary();
  await database().$transaction(async (store) => {
    const { id } = await store.user.findFirstOrThrow({
      where: { accessProfile: "admin" },
      select: { id: true },
    });
    await lockAccount(store, id);
    if (resetFactor) {
      await store.twoFactor.deleteMany({ where: { userId: id } });
      await store.recoveryCode.deleteMany({ where: { userId: id } });
    }
    await store.user.update({
      where: { id },
      data: {
        twoFactorEnabled: resetFactor ? false : undefined,
        temporaryPasswordUntil: secret.expiresAt,
        credentialVersion: { increment: 1 },
      },
    });
    await setCredential(store, id, secret.hash);
    await revokeCredentials(store, id);
    await store.auditEvent.create({
      data: {
        kind: resetFactor
          ? "admin.factor_recovered"
          : "admin.password_recovered",
        subjectId: id,
      },
    });
  });
  return password;
}
