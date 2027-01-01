import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_FRESH, DAY } from "@/modules/identity/domain/policy";
import type { SessionAccess } from "@/modules/identity/application/access";
import { ProvisionAccounts } from "@/modules/identity/application/provision";

const now = new Date("2026-01-01T10:00:00Z");
const actor: SessionAccess = {
  sessionId: "session",
  userId: "admin",
  name: "Ana",
  credentialVersion: 0,
  accessProfile: "admin",
  createdAt: now,
  lastActivityAt: now,
  temporaryPasswordUntil: null,
  twoFactorEnabled: true,
  mfaVerifiedAt: now,
  mfaRecoveryUntil: null,
  recoveryCodeCount: 8,
};
const details = {
  username: "testmember",
  name: "Ana Silva",
  email: "ana@example.test",
};
const temporary = "issued-temporary-password";
const secret = {
  hash: "test-digest",
  expiresAt: new Date(now.getTime() + DAY),
};
const previous = "Valid previous password";
const replacement = "New personal password";
const writer = {
  create: vi.fn().mockResolvedValue(undefined),
  reset: vi.fn().mockResolvedValue(undefined),
  resetMfa: vi.fn().mockResolvedValue(undefined),
  change: vi.fn().mockResolvedValue(true),
};
const hash = vi.fn().mockResolvedValue(secret.hash);
const compromised = vi.fn().mockResolvedValue(false);
const provision = new ProvisionAccounts({
  writer,
  now: () => now,
  temporaryPassword: () => temporary,
  hash,
  compromised,
});

beforeEach(() => vi.clearAllMocks());

describe("temporary password issuance", () => {
  it("creates an account with the hashed temporary password and a 24-hour validity", async () => {
    await expect(
      provision.create(actor, { ...details, email: " ANA@EXAMPLE.TEST " }),
    ).resolves.toBe(temporary);
    expect(hash).toHaveBeenCalledWith(temporary);
    expect(writer.create).toHaveBeenCalledWith(details, secret, actor);
  });

  it("passes the hashed credential and expiration to reset and resetMfa", async () => {
    await expect(provision.reset(actor, "member")).resolves.toBe(temporary);
    expect(writer.reset).toHaveBeenCalledWith("member", secret, actor);
    await expect(provision.resetMfa(actor, "member")).resolves.toBe(temporary);
    expect(writer.resetMfa).toHaveBeenCalledWith("member", secret, actor);
  });

  it("rejects invalid details and unauthorized issuance before writing", async () => {
    await expect(
      provision.create(actor, { ...details, username: "x" }),
    ).rejects.toThrow("invalidUsername");
    await expect(
      provision.create(actor, { ...details, name: "  " }),
    ).rejects.toThrow("invalidName");
    await expect(
      provision.create(actor, { ...details, email: "bad" }),
    ).rejects.toThrow("invalidEmail");
    await expect(
      provision.create({ ...actor, mfaVerifiedAt: null }, details),
    ).rejects.toThrow("secondFactorRequired");
    await expect(
      provision.reset({ ...actor, accessProfile: "user" }, "member"),
    ).rejects.toThrow("secondFactorRequired");
    await expect(
      provision.resetMfa({ ...actor, accessProfile: "user" }, "member"),
    ).rejects.toThrow("secondFactorRequired");
    expect(hash).not.toHaveBeenCalled();
    expect(writer.create).not.toHaveBeenCalled();
    expect(writer.reset).not.toHaveBeenCalled();
    expect(writer.resetMfa).not.toHaveBeenCalled();
  });
});

describe("password change", () => {
  it.each([
    ["short", replacement, "invalidCurrentPassword"],
    [previous, "short", "invalidPasswordLength"],
    [previous, previous, "passwordUnchanged"],
  ])(
    "rejects invalid password changes before verification",
    async (current, next, message) => {
      await expect(provision.change(actor, current, next)).rejects.toThrow(
        message,
      );
      expect(compromised).not.toHaveBeenCalled();
      expect(writer.change).not.toHaveBeenCalled();
    },
  );

  it.each(["admin", "user"] as const)(
    "requires a fresh %s factor for voluntary password changes",
    async (accessProfile) => {
      const stale = {
        ...actor,
        accessProfile,
        mfaVerifiedAt: new Date(now.getTime() - ADMIN_FRESH),
      };
      await expect(
        provision.change(stale, previous, replacement),
      ).rejects.toThrow("secondFactorRequired");
      expect(compromised).not.toHaveBeenCalled();
      expect(writer.change).not.toHaveBeenCalled();
    },
  );

  it("refuses breached passwords and propagates outages without writing", async () => {
    compromised
      .mockResolvedValueOnce(true)
      .mockRejectedValueOnce(new Error("Service unavailable"));
    await expect(
      provision.change(actor, previous, replacement),
    ).rejects.toThrow("compromisedPassword");
    await expect(
      provision.change(actor, previous, replacement),
    ).rejects.toThrow("Service unavailable");
    expect(writer.change).not.toHaveBeenCalled();
  });

  it("skips current password validation during mandatory temporary password change", async () => {
    const tempActor = {
      ...actor,
      temporaryPasswordUntil: new Date(now.getTime() + DAY),
    };
    await expect(
      provision.change(tempActor, null, replacement),
    ).resolves.toBeUndefined();
    expect(writer.change).toHaveBeenCalledWith({
      actor: tempActor,
      current: null,
      replacement,
    });
  });

  it("passes normalized credentials to the store and reports a stale session or incorrect credential", async () => {
    await expect(
      provision.change(actor, previous, "New password with cafe\u0301"),
    ).resolves.toBeUndefined();
    expect(writer.change).toHaveBeenCalledWith({
      actor,
      current: previous,
      replacement: "New password with café",
    });
    writer.change.mockResolvedValueOnce(false);
    await expect(
      provision.change(actor, previous, replacement),
    ).rejects.toThrow("passwordChangeFailed");
  });
});
