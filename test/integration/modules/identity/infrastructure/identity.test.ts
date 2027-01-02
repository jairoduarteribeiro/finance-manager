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
import type { SessionAccess } from "@/modules/identity/application/access";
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
  withMfaLock,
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
import {
  login,
  postLoginDestination,
} from "@/modules/identity/infrastructure/login";
import {
  completeMfa,
  enrollmentAllowed,
  hasVerifiedTwoFactor,
  issueRecoveryCodes,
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

async function account(
  accessProfile: SessionAccess["accessProfile"],
  fields = {},
) {
  const details = accessProfile === "admin" ? adminDetails : memberDetails;
  const userId = await insertAccount(database(), {
    details,
    accessProfile,
    secret: issued(),
  });
  return database().user.update({
    where: { id: userId },
    data: {
      temporaryPasswordUntil: null,
      twoFactorEnabled: accessProfile === "admin",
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
  const recoveryCodeCount = await database().recoveryCode.count({
    where: { userId: user.id },
  });
  const access: SessionAccess = {
    sessionId: row.id,
    userId: row.userId,
    name: user.name,
    accessProfile: user.accessProfile,
    createdAt: row.createdAt,
    lastActivityAt: row.lastActivityAt,
    temporaryPasswordUntil: user.temporaryPasswordUntil,
    credentialVersion: row.credentialVersion,
    mfaVerifiedAt: row.mfaVerifiedAt,
    mfaRecoveryUntil: row.mfaRecoveryUntil,
    recoveryCodeCount,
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

async function addRecoveryCodes(userId: string) {
  await database().recoveryCode.create({
    data: { userId, digest: digestCode(temporaryPassword()) },
  });
}

describe("account and session persistence", () => {
  it("creates a member and records the issuing administrator", async () => {
    const admin = await account("admin");
    await addRecoveryCodes(admin.id);
    const { access } = await session(admin);
    const initial = issued();
    await accountWriter.create(memberDetails, initial, access);
    const member = await database().user.findUniqueOrThrow({
      where: { username: memberDetails.username },
    });
    expect(member.accessProfile).toBe("user");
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
    await addRecoveryCodes(admin.id);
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

  it("invalidates the user's sessions and pending challenges atomically on reset while preserving MFA", async () => {
    const adminUser = await account("admin");
    await addRecoveryCodes(adminUser.id);
    const admin = await session(adminUser);
    const member = await account("user", { twoFactorEnabled: true });
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: member.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    await addRecoveryCodes(member.id);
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
      twoFactorEnabled: true,
    });
    expect(
      await database().twoFactor.count({ where: { userId: member.id } }),
    ).toBe(1);
    expect(
      await database().recoveryCode.count({ where: { userId: member.id } }),
    ).toBe(1);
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

  it("removes a user's MFA factor, recovery codes, and sessions while issuing a temporary password on resetMfa", async () => {
    const adminUser = await account("admin");
    await addRecoveryCodes(adminUser.id);
    const admin = await session(adminUser);
    const staleAdmin = await session(adminUser, {
      mfaVerifiedAt: new Date(Date.now() - ADMIN_FRESH),
    });
    const member = await account("user", { twoFactorEnabled: true });
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: member.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    await addRecoveryCodes(member.id);
    const previous = await session(member);
    await challenge(member.id);
    const next = {
      hash: await hashPassword(replacement),
      expiresAt: issued().expiresAt,
    };
    await expect(
      accountWriter.resetMfa(member.id, next, staleAdmin.access),
    ).rejects.toThrow("secondFactorRequired");
    await expect(
      accountWriter.resetMfa(adminUser.id, next, admin.access),
    ).rejects.toThrow("accountNotFound");
    await accountWriter.resetMfa(member.id, next, admin.access);
    expect(
      await database().user.findUnique({ where: { id: member.id } }),
    ).toMatchObject({
      credentialVersion: 1,
      temporaryPasswordUntil: next.expiresAt,
      twoFactorEnabled: false,
    });
    expect(
      await database().twoFactor.count({ where: { userId: member.id } }),
    ).toBe(0);
    expect(
      await database().recoveryCode.count({ where: { userId: member.id } }),
    ).toBe(0);
    expect(await storedCredential(member.id)).toBe(next.hash);
    expect(
      await database().session.findUnique({ where: { id: previous.row.id } }),
    ).toBeNull();
    expect(
      await database().verification.count({ where: { value: member.id } }),
    ).toBe(0);
    expect(await database().auditEvent.findFirst()).toMatchObject({
      kind: "mfa.reset",
      actorId: adminUser.id,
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
    ).rejects.toThrow("invalidCurrentPassword");
    await expect(
      accountWriter.change({
        actor: initiator.access,
        current: null,
        replacement: password,
      }),
    ).rejects.toThrow("passwordUnchanged");
    await expect(
      accountWriter.change({
        actor: initiator.access,
        current: null,
        replacement,
      }),
    ).resolves.toBe(true);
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

  it("rejects an expired temporary password and a stale factor for both profiles", async () => {
    const member = await account("user", { twoFactorEnabled: true });
    await addRecoveryCodes(member.id);
    const staleMember = await session(member, {
      mfaVerifiedAt: new Date(Date.now() - ADMIN_FRESH),
    });
    const admin = await account("admin");
    await addRecoveryCodes(admin.id);
    const stale = await session(admin, {
      mfaVerifiedAt: null,
    });
    const expiredUserId = await insertAccount(database(), {
      details: {
        username: "expiredmember",
        name: "Expired Member",
        email: "expired@example.test",
      },
      accessProfile: "user",
      secret: { hash: digest, expiresAt: new Date(0) },
    });
    const expired = await session(
      await database().user.findUniqueOrThrow({ where: { id: expiredUserId } }),
    );
    await expect(
      accountWriter.change({
        actor: expired.access,
        current: password,
        replacement,
      }),
    ).resolves.toBe(false);
    await expect(
      accountWriter.change({
        actor: stale.access,
        current: password,
        replacement,
      }),
    ).rejects.toThrow("secondFactorRequired");
    await expect(
      accountWriter.change({
        actor: staleMember.access,
        current: password,
        replacement,
      }),
    ).rejects.toThrow("secondFactorRequired");
    expect(await storedCredential(stale.access.userId)).toBe(digest);
    expect(await storedCredential(staleMember.access.userId)).toBe(digest);
  });

  it("extends activity only for a valid Better Auth session with the current credential version", async () => {
    const user = await account("user");
    const cookie = await authCookie(user.username);
    await expect(getAccess(headers)).resolves.toBeNull();
    await expect(getAccess(cookie)).resolves.toMatchObject({
      userId: user.id,
      accessProfile: "user",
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
    await expect(postLoginDestination(" TestMember ")).resolves.toBe(
      "/setup-mfa",
    );
    await expect(postLoginDestination("unknownmember")).resolves.toBe("/");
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
    const verificationsBefore = await database().verification.count();
    const member = await account("user", {
      temporaryPasswordUntil: new Date(0),
    });
    await expect(
      login({ username: member.username, password, headers }),
    ).resolves.toBeNull();
    expect(await database().session.count()).toBe(0);
    expect(await database().verification.count()).toBe(verificationsBefore);
  });

  it("accepts a 65-emoji password across Better Auth sign-in", async () => {
    const emojiPassword = "🔑".repeat(65);
    const emojiHash = await hashPassword(emojiPassword);
    const userId = await insertAccount(database(), {
      details: memberDetails,
      accessProfile: "user",
      secret: { hash: emojiHash, expiresAt: issued().expiresAt },
    });
    await database().user.update({
      where: { id: userId },
      data: { temporaryPasswordUntil: null },
    });
    await expect(
      login({
        username: memberDetails.username,
        password: emojiPassword,
        headers,
      }),
    ).resolves.toEqual({ proof: null });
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

  it("serializes MFA operations with a database-backed per-account lock", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const first = withMfaLock("test-admin", async () => {
      await gate;
      return "first";
    });
    await new Promise((resolve) => setTimeout(resolve, 25));
    await expect(
      withMfaLock("test-admin", () => Promise.resolve("second")),
    ).resolves.toEqual({
      acquired: false,
    });
    release();
    await expect(first).resolves.toEqual({ acquired: true, value: "first" });
    await expect(
      withMfaLock("test-admin", () => Promise.resolve("after")),
    ).resolves.toEqual({
      acquired: true,
      value: "after",
    });
  });
});

describe("enrollment and recovery", () => {
  it("stores only code digests, consumes one code at a time, keeps MFA enforced, and prevents overwriting a verified factor", async () => {
    const user = await account("admin");
    const { access, row } = await session(user);
    await challenge(user.id);
    const factor = await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        secret: "fixture",
        backupCodes: "fixture",
        verified: true,
      },
    });
    await expect(
      database().twoFactor.update({
        where: { id: factor.id },
        data: { secret: "replacement", verified: false },
      }),
    ).rejects.toThrow(/Verified two-factor secret cannot be overwritten/);
    expect(await hasVerifiedTwoFactor(user.id)).toBe(true);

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
    await expect(
      recoverFactor({ ...input, code: "short" }),
    ).resolves.toBeNull();
    await expect(
      recoverFactor({ ...input, code: temporaryPassword() }),
    ).resolves.toBeNull();
    await expect(
      recoverFactor({ ...input, password: "wrong valid-length password" }),
    ).resolves.toBeNull();
    const outcomes = await Promise.all([
      recoverFactor(input),
      recoverFactor(input),
    ]);
    expect(outcomes.filter(Boolean)).toEqual([
      { userId: user.id, credentialVersion: 1 },
    ]);
    expect(await database().recoveryCode.count()).toBe(7);
    expect(await database().session.count()).toBe(0);
    expect(await database().verification.count()).toBe(0);
    expect(await database().twoFactor.count()).toBe(0);
    expect(
      await database().user.findUnique({ where: { id: user.id } }),
    ).toMatchObject({ twoFactorEnabled: true, credentialVersion: 1 });
    expect(
      await database().auditEvent.count({ where: { kind: "mfa.recovered" } }),
    ).toBe(1);

    const recoveredUser = await database().user.findUniqueOrThrow({
      where: { id: user.id },
    });
    const recoverySession = await session(recoveredUser, {
      mfaVerifiedAt: null,
      mfaRecoveryUntil: new Date(Date.now() + MINUTE),
    });
    await expect(enrollmentAllowed(recoverySession.access)).resolves.toBe(true);
    await database().twoFactor.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        secret: "replacement-secret",
        backupCodes: "fixture",
        verified: true,
      },
    });
    await expect(enrollmentAllowed(recoverySession.access)).resolves.toBe(
      false,
    );
    const reissued = await issueRecoveryCodes({
      access: recoverySession.access,
      token: recoverySession.row.token,
    });
    expect(reissued).toHaveLength(8);
    expect(await database().recoveryCode.count()).toBe(8);
    expect(
      await database().session.findUniqueOrThrow({
        where: { id: recoverySession.row.id },
      }),
    ).toMatchObject({ mfaRecoveryUntil: null });
    const active = await session(recoveredUser);
    const regenerated = await issueRecoveryCodes({
      access: active.access,
      token: active.row.token,
    });
    expect(regenerated).toHaveLength(8);
    expect(
      await database().auditEvent.count({
        where: { kind: "mfa.recovery_codes_regenerated" },
      }),
    ).toBe(1);
  });

  it("requires a current session and completed password change for enrollment and allows member enrollment and recovery", async () => {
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

    const memberUser = await account("user", { twoFactorEnabled: true });
    const member = await session(memberUser);
    const codes = await completeMfa({
      access: member.access,
      token: member.row.token,
      enrollment: true,
    });
    expect(codes).toHaveLength(8);
    await expect(
      recoverFactor({
        username: memberDetails.username,
        password,
        code: codes[0],
      }),
    ).resolves.toEqual({ userId: memberUser.id, credentialVersion: 1 });
    expect(
      await database().auditEvent.count({
        where: { kind: "mfa.recovered", actorId: memberUser.id },
      }),
    ).toBe(1);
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
    expect(user.accessProfile).toBe("admin");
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
