import { randomUUID } from "node:crypto";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { database } from "@/shared/infrastructure/database";
import type { Access } from "@/modules/identity/application/access";
import {
  ADMIN_FRESH,
  AUDIT_RETENTION,
  DAY,
  MINUTE,
} from "@/modules/identity/domain/policy";
import {
  accountWriter,
  credential,
  insertAccount,
} from "@/modules/identity/infrastructure/account-store";
import {
  attempt,
  clearAttempts,
  pruneSecurityData,
  recordFailure,
  recordTotp,
} from "@/modules/identity/infrastructure/attempts";
import {
  auth,
  withCredentialVersion,
} from "@/modules/identity/infrastructure/auth";
import {
  digestCode,
  hashPassword,
  temporaryPassword,
  verifyPassword,
} from "@/modules/identity/infrastructure/credentials";
import { login } from "@/modules/identity/infrastructure/login";
import {
  completeMfa,
  enrollmentAllowed,
  readChallenge,
  recoverFactor,
} from "@/modules/identity/infrastructure/mfa";
import {
  recoverAdministrator,
  seedAdministrator,
} from "@/modules/identity/infrastructure/operator";
import { getAccess } from "@/modules/identity/infrastructure/sessions";

const password = "Synthetic account password for integration";
const replacement = "Replacement password for integration only";
const headers = new Headers();
const adminDetails = {
  username: "testadmin",
  name: "Test Admin",
  email: "admin@example.test",
};
const memberDetails = {
  username: "testmember",
  name: "Test Member",
  email: "member@example.test",
};
let digest: string;

beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "synthetic-vitest-identity-session-secret");
  vi.stubEnv("BETTER_AUTH_URL", "http://127.0.0.1:3100");
  if (!(
    process.env.DATABASE_URL &&
    /\/test_integration_[a-f0-9]+$/.test(process.env.DATABASE_URL)
  )) {
    throw new Error(
      "Run the integration suite against its disposable test database.",
    );
  }
  digest = await hashPassword(password);
});

afterAll(async () => {
  await database().$disconnect();
  vi.unstubAllEnvs();
});

beforeEach(async () => {
  const store = database();
  await store.$transaction([
    store.auditEvent.deleteMany(),
    store.attempt.deleteMany(),
    store.verification.deleteMany(),
    store.user.deleteMany(),
  ]);
});
afterEach(() => vi.useRealTimers());

const issued = () => ({ hash: digest, expiresAt: new Date(Date.now() + DAY) });

async function account(role: Access["role"], fields = {}) {
  const details = role === "admin" ? adminDetails : memberDetails;
  const userId = await insertAccount(database(), {
    details,
    role,
    secret: issued(),
  });
  return database().user.update({
    where: { id: userId },
    data: {
      temporaryPasswordUntil: null,
      twoFactorEnabled: role === "admin",
      ...fields,
    },
  });
}

async function session(user: Awaited<ReturnType<typeof account>>, fields = {}) {
  const now = new Date();
  const row = await database().session.create({
    data: {
      id: randomUUID(),
      token: randomUUID(),
      userId: user.id,
      expiresAt: new Date(Date.now() + DAY),
      credentialVersion: user.credentialVersion,
      mfaVerifiedAt: user.twoFactorEnabled ? now : null,
      ...fields,
    },
  });
  const access: Access = {
    sessionId: row.id,
    userId: row.userId,
    name: user.name,
    role: user.role,
    createdAt: row.createdAt,
    lastActivityAt: row.lastActivityAt,
    temporaryPasswordUntil: user.temporaryPasswordUntil,
    credentialVersion: row.credentialVersion,
    mfaVerifiedAt: row.mfaVerifiedAt,
    twoFactorEnabled: user.twoFactorEnabled,
  };
  return { row, access };
}

async function challenge(userId: string) {
  return database().verification.create({
    data: {
      id: randomUUID(),
      identifier: randomUUID(),
      value: userId,
      expiresAt: issued().expiresAt,
    },
  });
}

async function storedCredential(userId: string) {
  const saved = await credential(database(), userId);
  if (!saved?.password) throw new Error("Fixture credential missing");
  return saved.password;
}

async function authCookie(username: string) {
  const response = await withCredentialVersion(0, () =>
    auth().signInUsername({
      body: { username, password },
      returnHeaders: true,
    }),
  );
  const cookie = response.headers
    .getSetCookie()
    .map((entry) => entry.split(";")[0])
    .join("; ");
  return new Headers({ cookie });
}

describe("account and session persistence", () => {
  it("creates a member and records the issuing administrator", async () => {
    const { access } = await session(await account("admin"));
    const initial = issued();
    await accountWriter.create(memberDetails, initial, access);
    const member = await database().user.findUniqueOrThrow({
      where: { username: memberDetails.username },
    });
    expect(member.role).toBe("user");
    expect(member.temporaryPasswordUntil).toEqual(initial.expiresAt);
    expect(await storedCredential(member.id)).toBe(digest);
    expect(await database().auditEvent.findFirst()).toMatchObject({
      kind: "account.created",
      actorId: access.userId,
      subjectId: member.id,
    });
  });

  it("rejects a stale or missing admin session and protects the admin from member resets", async () => {
    const admin = await account("admin");
    const fresh = await session(admin);
    const stale = await session(admin, {
      mfaVerifiedAt: new Date(Date.now() - ADMIN_FRESH),
    });
    await expect(
      accountWriter.create(memberDetails, issued(), stale.access),
    ).rejects.toThrow("secondFactorRequired");
    await expect(
      accountWriter.reset(admin.id, issued(), fresh.access),
    ).rejects.toThrow("accountNotFound");
    await database().session.delete({ where: { id: fresh.row.id } });
    await expect(
      accountWriter.create(memberDetails, issued(), fresh.access),
    ).rejects.toThrow("secondFactorRequired");
    expect(await database().auditEvent.count()).toBe(0);
  });

  it("invalidates the user's sessions and pending challenges atomically on reset", async () => {
    const admin = await session(await account("admin"));
    const member = await account("user");
    const previous = await session(member);
    await challenge(member.id);
    await challenge(admin.access.userId);
    const next = {
      hash: await hashPassword(replacement),
      expiresAt: issued().expiresAt,
    };
    await accountWriter.reset(member.id, next, admin.access);
    expect(
      await database().user.findUnique({ where: { id: member.id } }),
    ).toMatchObject({
      credentialVersion: 1,
      temporaryPasswordUntil: next.expiresAt,
    });
    expect(await storedCredential(member.id)).toBe(next.hash);
    expect(
      await database().session.findUnique({ where: { id: previous.row.id } }),
    ).toBeNull();
    expect(
      await database().verification.count({ where: { value: member.id } }),
    ).toBe(0);
    expect(
      await database().verification.count({
        where: { value: admin.access.userId },
      }),
    ).toBe(1);
    expect(await database().auditEvent.findFirst()).toMatchObject({
      kind: "password.reset",
      subjectId: member.id,
    });
  });

  it("keeps the initiating session on password change and invalidates every other credential version", async () => {
    const user = await account("user", {
      temporaryPasswordUntil: issued().expiresAt,
    });
    const initiator = await session(user);
    await session(user);
    await challenge(user.id);
    const input = { actor: initiator.access, current: password, replacement };
    await expect(
      accountWriter.change({ ...input, current: "incorrect password" }),
    ).resolves.toBe(false);
    await expect(accountWriter.change(input)).resolves.toBe(true);
    await expect(
      verifyPassword(await storedCredential(user.id), replacement),
    ).resolves.toBe(true);
    expect(
      await database().session.findMany({ where: { userId: user.id } }),
    ).toMatchObject([{ id: initiator.row.id, credentialVersion: 1 }]);
    expect(await database().verification.count()).toBe(0);
    expect(
      await database().user.findUnique({ where: { id: user.id } }),
    ).toMatchObject({ temporaryPasswordUntil: null });
    expect(await database().auditEvent.findFirst()).toMatchObject({
      kind: "password.changed",
      actorId: user.id,
    });
  });

  it("rejects an expired temporary password and a stale administrator factor", async () => {
    const expired = await session(
      await account("user", { temporaryPasswordUntil: new Date(0) }),
    );
    const stale = await session(await account("admin"), {
      mfaVerifiedAt: null,
    });
    for (const { access } of [expired, stale]) {
      await expect(
        accountWriter.change({ actor: access, current: password, replacement }),
      ).resolves.toBe(false);
    }
    expect(await storedCredential(stale.access.userId)).toBe(digest);
  });

  it("extends activity only for a valid Better Auth session with the current credential version", async () => {
    const user = await account("user");
    const cookie = await authCookie(user.username);
    await expect(getAccess(headers)).resolves.toBeNull();
    await expect(getAccess(cookie)).resolves.toMatchObject({
      userId: user.id,
      role: "user",
    });
    await database().session.updateMany({
      data: { lastActivityAt: new Date(0) },
    });
    await expect(getAccess(cookie)).resolves.toBeNull();
    await database().session.updateMany({
      data: { lastActivityAt: new Date() },
    });
    await database().user.update({
      where: { id: user.id },
      data: { credentialVersion: 1 },
    });
    await expect(getAccess(cookie)).resolves.toBeNull();
  });
});

describe("login and protection against repeated attempts", () => {
  it("authenticates normalized usernames and records generic failures", async () => {
    await account("user");
    await expect(
      login({ username: " TestMember ", password, headers }),
    ).resolves.toEqual({ proof: null });
    await expect(
      login({ username: "unknownmember", password, headers }),
    ).resolves.toBeNull();
    await expect(
      login({ username: "x", password, headers }),
    ).resolves.toBeNull();
    await expect(
      login({ username: memberDetails.username, password: "x", headers }),
    ).resolves.toBeNull();
    expect(await database().auditEvent.findMany()).toMatchObject([
      { kind: "login.failed", success: false },
    ]);
  });

  it("issues a version-bound challenge for an administrator and rejects an expired temporary login", async () => {
    const admin = await account("admin");
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: admin.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    const result = await login({ username: admin.username, password, headers });
    expect(readChallenge(result?.proof ?? undefined)).toEqual({
      userId: admin.id,
      version: 0,
    });
    const member = await account("user", {
      temporaryPasswordUntil: new Date(0),
    });
    await expect(
      login({ username: member.username, password, headers }),
    ).resolves.toBeNull();
  });

  it("enforces account and client limits, with cooldown and explicit reset", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const forwarded = new Headers({
      "x-forwarded-for": "192.0.2.1, 198.51.100.2",
    });
    for (let count = 0; count < 5; count++) {
      await expect(attempt("login", "target", forwarded)).resolves.toBe(true);
    }
    await expect(attempt("login", "target", headers)).resolves.toBe(false);
    vi.setSystemTime(new Date(Date.now() + 1_000));
    await expect(attempt("login", "target", headers)).resolves.toBe(true);
    await clearAttempts("login", "target");
    await expect(attempt("login", "target", headers)).resolves.toBe(true);
    for (let count = 0; count < 30; count++) {
      await expect(
        attempt("change", `member-${String(count)}`, forwarded),
      ).resolves.toBe(true);
    }
    await expect(attempt("change", "other", forwarded)).resolves.toBe(false);
    vi.setSystemTime(new Date(Date.now() + MINUTE));
    await expect(attempt("change", "other", forwarded)).resolves.toBe(true);
  });

  it("records a factor proof once within its validity window", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const proof = () => recordTotp("test-admin", "123456");
    const results = await Promise.all([proof(), proof()]);
    expect(results.sort()).toEqual([false, true]);
    vi.setSystemTime(new Date(Date.now() + 90_000));
    await expect(proof()).resolves.toBe(true);
  });
});

describe("enrollment and recovery", () => {
  it("stores only code digests, consumes codes once, and invalidates the old factor and sessions", async () => {
    const user = await account("admin");
    const { access, row } = await session(user);
    await challenge(user.id);
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    const codes = await completeMfa({
      access,
      token: row.token,
      enrollment: true,
    });
    expect(codes).toHaveLength(8);
    const stored = await database().recoveryCode.findMany();
    expect(stored.map(({ digest }) => digest).sort()).toEqual(
      codes.map(digestCode).sort(),
    );
    await expect(
      completeMfa({ access, token: row.token, enrollment: false }),
    ).resolves.toEqual([]);
    const input = { username: user.username, password, code: codes[0] };
    await expect(recoverFactor({ ...input, code: "short" })).resolves.toBe(
      false,
    );
    await expect(
      recoverFactor({ ...input, code: temporaryPassword() }),
    ).resolves.toBe(false);
    await expect(
      recoverFactor({ ...input, password: "wrong valid-length password" }),
    ).resolves.toBe(false);
    expect(
      (await Promise.all([recoverFactor(input), recoverFactor(input)])).sort(),
    ).toEqual([false, true]);
    expect(await database().recoveryCode.count()).toBe(0);
    expect(await database().session.count()).toBe(0);
    expect(await database().verification.count()).toBe(0);
    expect(await database().twoFactor.count()).toBe(0);
    expect(
      await database().user.findUnique({ where: { id: user.id } }),
    ).toMatchObject({ twoFactorEnabled: false, credentialVersion: 1 });
    expect(
      await database().auditEvent.count({ where: { kind: "mfa.recovered" } }),
    ).toBe(1);
  });

  it("requires the current administrator session and completed password change for enrollment", async () => {
    const admin = await account("admin", {
      temporaryPasswordUntil: issued().expiresAt,
      twoFactorEnabled: false,
    });
    const { access, row } = await session(admin);
    await expect(enrollmentAllowed(access)).resolves.toBe(false);
    await database().user.update({
      where: { id: admin.id },
      data: { temporaryPasswordUntil: null },
    });
    await expect(enrollmentAllowed(access)).resolves.toBe(true);
    await expect(
      completeMfa({ access, token: row.token, enrollment: true }),
    ).rejects.toThrow("Access changed");
    await database().user.update({
      where: { id: admin.id },
      data: { twoFactorEnabled: true, credentialVersion: 1 },
    });
    await expect(enrollmentAllowed(access)).resolves.toBe(false);
    await expect(
      completeMfa({ access, token: row.token, enrollment: true }),
    ).rejects.toThrow("Access changed");
    const member = await session(await account("user"));
    await expect(
      completeMfa({
        access: member.access,
        token: member.row.token,
        enrollment: true,
      }),
    ).rejects.toThrow("Access changed");
    await expect(
      recoverFactor({
        username: memberDetails.username,
        password,
        code: temporaryPassword(),
      }),
    ).resolves.toBe(false);
  });

  it("seeds a single administrator, and preserves or clears the old factor as authorized by the operator", async () => {
    await expect(
      seedAdministrator({ ...adminDetails, name: "" }),
    ).rejects.toThrow("Provide a valid name");
    const results = await Promise.all([
      seedAdministrator(adminDetails),
      seedAdministrator(adminDetails),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    const user = await database().user.findUniqueOrThrow({
      where: { username: adminDetails.username },
    });
    expect(user.role).toBe("admin");
    await database().user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true },
    });
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    await database().recoveryCode.create({
      data: { userId: user.id, digest: "fixture" },
    });
    await session(user);
    const temporary = await recoverAdministrator(false);
    await expect(
      verifyPassword(await storedCredential(user.id), temporary),
    ).resolves.toBe(true);
    expect(await database().session.count()).toBe(0);
    expect(await database().twoFactor.count()).toBe(1);
    expect(await database().recoveryCode.count()).toBe(1);
    await recoverAdministrator(true);
    expect(await database().twoFactor.count()).toBe(0);
    expect(await database().recoveryCode.count()).toBe(0);
    expect(
      await database().user.findUnique({ where: { id: user.id } }),
    ).toMatchObject({ twoFactorEnabled: false, credentialVersion: 2 });
    expect(
      await database().auditEvent.findMany({
        orderBy: { createdAt: "asc" },
        select: { kind: true },
      }),
    ).toEqual([
      { kind: "admin.seeded" },
      { kind: "admin.password_recovered" },
      { kind: "admin.factor_recovered" },
    ]);
  });

  it("prunes expired security records while retaining live credentials and recent audit events", async () => {
    const user = await account("user");
    const old = new Date(Date.now() - AUDIT_RETENTION - DAY);
    await session(user, { expiresAt: old });
    await session(user);
    await challenge(user.id);
    await database().verification.create({
      data: {
        id: randomUUID(),
        identifier: "old",
        value: user.id,
        expiresAt: old,
      },
    });
    await database().auditEvent.create({
      data: { kind: "expired", createdAt: old },
    });
    await recordFailure("recent");
    await database().attempt.create({
      data: { key: "old", count: 1, nextAllowedAt: old, expiresAt: old },
    });
    await attempt("login", "live", headers);
    await pruneSecurityData();
    expect(await database().session.count()).toBe(1);
    expect(await database().verification.count()).toBe(1);
    expect(await database().auditEvent.findFirst()).toMatchObject({
      kind: "recent",
      success: false,
    });
    expect(
      await database().attempt.findUnique({ where: { key: "old" } }),
    ).toBeNull();
    expect(await database().attempt.count()).toBe(2);
  });
});
