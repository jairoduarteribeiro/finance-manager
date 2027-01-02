import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionAccess } from "@/modules/identity/application/access";
import {
  beginMfa,
  regenerateRecoveryCodes,
  verifyMfa,
} from "@/modules/identity/infrastructure/mfa-next";

const mocks = vi.hoisted(() => ({
  getAccess: vi.fn(),
  enrollmentAllowed: vi.fn(),
  attempt: vi.fn(),
  enable: vi.fn(),
  verify: vi.fn(),
  getSession: vi.fn(),
  challenge: vi.fn(),
  recordTotp: vi.fn(),
  complete: vi.fn(),
  issueCodes: vi.fn(),
  clear: vi.fn(),
  failure: vi.fn(),
  removeCookie: vi.fn(),
  withMfaLock: vi.fn(
    async <Result>(_userId: string, work: () => Promise<Result>) => ({
      acquired: true as const,
      value: await work(),
    }),
  ),
  request: new Headers({ cookie: "test-request-cookie" }),
  withVersion: vi.fn(<Result>(_version: number, work: () => Result) => work()),
}));

vi.mock("next/headers", () => ({
  headers: () => Promise.resolve(mocks.request),
  cookies: () =>
    Promise.resolve({
      get: () => ({ value: "signed-challenge" }),
      toString: () => "updated-session=test",
      delete: mocks.removeCookie,
    }),
}));
vi.mock("@/modules/identity/infrastructure/auth", () => ({
  withCredentialVersion: mocks.withVersion,
  auth: () => ({
    verifyTOTP: mocks.verify,
    enableTwoFactor: mocks.enable,
    getSession: mocks.getSession,
  }),
}));
vi.mock("@/modules/identity/infrastructure/sessions", () => ({
  getAccess: mocks.getAccess,
}));
vi.mock("@/modules/identity/infrastructure/attempts", () => ({
  attempt: mocks.attempt,
  clearAttempts: mocks.clear,
  recordFailure: mocks.failure,
  recordTotp: mocks.recordTotp,
  withMfaLock: mocks.withMfaLock,
}));
vi.mock("@/modules/identity/infrastructure/mfa", () => ({
  completeMfa: mocks.complete,
  issueRecoveryCodes: mocks.issueCodes,
  readChallenge: mocks.challenge,
  enrollmentAllowed: mocks.enrollmentAllowed,
}));

const now = new Date();
const actor: SessionAccess = {
  userId: "test-admin",
  sessionId: "test-session",
  credentialVersion: 3,
  name: "Test",
  accessProfile: "admin",
  createdAt: now,
  lastActivityAt: now,
  temporaryPasswordUntil: null,
  twoFactorEnabled: true,
  mfaVerifiedAt: null,
  mfaRecoveryUntil: null,
  recoveryCodeCount: 8,
};
const code = "123456";
const password = "Synthetic password for MFA";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getAccess.mockResolvedValue(actor);
  mocks.enrollmentAllowed.mockResolvedValue(true);
  mocks.attempt.mockResolvedValue(true);
  mocks.getSession.mockResolvedValue({ session: { token: "test-token" } });
  mocks.recordTotp.mockResolvedValue(true);
  mocks.complete.mockResolvedValue([]);
  mocks.issueCodes.mockResolvedValue(["new-code"]);
  mocks.withMfaLock.mockImplementation(
    async <Result>(_userId: string, work: () => Promise<Result>) => ({
      acquired: true as const,
      value: await work(),
    }),
  );
  mocks.withVersion.mockImplementation(
    <Result>(_version: number, work: () => Result) => work(),
  );
});

describe("Next MFA enrollment", () => {
  it("checks the password and uses the actor's current version to set up a local QR code", async () => {
    mocks.enable.mockResolvedValue({
      method: "totp",
      totpURI: "otpauth://totp/Test?secret=FIXTURE",
    });
    const data = await beginMfa(password);
    expect(data.setupKey).toBe("FIXTURE");
    expect(data.totpUri).toBe("otpauth://totp/Test?secret=FIXTURE");
    expect(data.qr).toMatch(/^data:image\/png;base64,/);
    expect(mocks.withMfaLock).toHaveBeenCalledWith(
      actor.userId,
      expect.any(Function),
    );
    expect(mocks.withVersion).toHaveBeenCalledWith(
      actor.credentialVersion,
      expect.any(Function),
    );
    expect(mocks.enable).toHaveBeenCalledWith({
      headers: mocks.request,
      body: { password },
    });
  });

  it("rejects concurrent enrollment requests when the per-account lock is busy", async () => {
    mocks.withMfaLock.mockResolvedValueOnce({ acquired: false } as never);
    await expect(beginMfa(password)).rejects.toThrow("tryAgainLater");
    expect(mocks.enable).not.toHaveBeenCalled();
  });

  it("rejects a weak current password, unavailable enrollment, and exhausted attempts", async () => {
    await expect(beginMfa("short")).rejects.toThrow("invalidCurrentPassword");
    mocks.getAccess.mockResolvedValueOnce(null);
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupUnavailable");
    mocks.enrollmentAllowed.mockResolvedValueOnce(false);
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupUnavailable");
    mocks.attempt.mockResolvedValueOnce(false);
    await expect(beginMfa(password)).rejects.toThrow("tryAgainLater");
    expect(mocks.enable).not.toHaveBeenCalled();
  });

  it("records rejected enrollment and never returns a secret for a different method", async () => {
    mocks.enable
      .mockResolvedValueOnce({ method: "otp" })
      .mockRejectedValueOnce(new Error("auth failure"));
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupFailed");
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupFailed");
    expect(mocks.failure).toHaveBeenCalledWith("mfa.enrollment_failed");
  });
});

describe("Next MFA verification", () => {
  it("accepts a pending login proof only if the resulting session matches its actor and version", async () => {
    mocks.getAccess.mockResolvedValueOnce(null);
    mocks.challenge.mockReturnValueOnce({
      userId: actor.userId,
      version: actor.credentialVersion,
    });
    await expect(verifyMfa(code, false)).resolves.toEqual([]);
    expect(mocks.verify).toHaveBeenCalledWith({
      headers: mocks.request,
      body: { code, trustDevice: false },
    });
    expect(mocks.getSession.mock.calls[0]?.[0]).toEqual({
      headers: new Headers({ cookie: "updated-session=test" }),
    });
    expect(mocks.complete).toHaveBeenCalledWith({
      access: actor,
      token: "test-token",
      enrollment: false,
    });
    expect(mocks.removeCookie).toHaveBeenCalledWith("finance_mfa");
    expect(mocks.clear).toHaveBeenCalledWith("mfa", actor.userId);
  });

  it("returns recovery codes when initial enrollment is verified", async () => {
    mocks.complete.mockResolvedValueOnce(["synthetic-recovery-code"]);
    await expect(verifyMfa("123 456", true)).resolves.toEqual([
      "synthetic-recovery-code",
    ]);
    expect(mocks.verify).toHaveBeenCalledWith({
      headers: mocks.request,
      body: { code: "123456", trustDevice: false },
    });
    expect(mocks.complete).toHaveBeenCalledWith({
      access: actor,
      token: "test-token",
      enrollment: true,
    });
  });

  it("allows an enrolled user to verify their second factor", async () => {
    const member: SessionAccess = { ...actor, accessProfile: "user" };
    mocks.getAccess.mockResolvedValueOnce(member).mockResolvedValueOnce(member);
    await expect(verifyMfa(code, false)).resolves.toEqual([]);
    expect(mocks.complete).toHaveBeenCalledWith({
      access: member,
      token: "test-token",
      enrollment: false,
    });
  });

  it("rejects malformed, unauthorized, or throttled requests before reaching the factor verifier", async () => {
    await expect(verifyMfa("123", false)).rejects.toThrow(
      "mfaCodeMustHaveSixDigits",
    );
    mocks.getAccess.mockResolvedValueOnce(null);
    await expect(verifyMfa(code, true)).rejects.toThrow("mfaSetupUnavailable");
    mocks.getAccess.mockResolvedValueOnce(null);
    await expect(verifyMfa(code, false)).rejects.toThrow("mfaSignInRequired");
    mocks.getAccess.mockResolvedValueOnce({
      ...actor,
      accessProfile: "user",
      twoFactorEnabled: false,
    });
    await expect(verifyMfa(code, false)).rejects.toThrow("mfaSetupUnavailable");
    mocks.getAccess.mockResolvedValueOnce({
      ...actor,
      mfaRecoveryUntil: new Date(now.getTime() + 60_000),
    });
    await expect(verifyMfa(code, false)).rejects.toThrow("mfaSetupUnavailable");
    mocks.attempt.mockResolvedValueOnce(false);
    await expect(verifyMfa(code, false)).rejects.toThrow("tryAgainLater");
    mocks.withMfaLock.mockResolvedValueOnce({ acquired: false } as never);
    await expect(verifyMfa(code, false)).rejects.toThrow("tryAgainLater");
    expect(mocks.verify).not.toHaveBeenCalled();
  });

  it("issues recovery codes only for an authenticated session", async () => {
    await expect(regenerateRecoveryCodes()).resolves.toEqual(["new-code"]);
    expect(mocks.issueCodes).toHaveBeenCalledWith({
      access: actor,
      token: "test-token",
    });
    mocks.getAccess.mockResolvedValueOnce(null);
    await expect(regenerateRecoveryCodes()).rejects.toThrow("signInRequired");
  });

  it.each([
    null,
    { ...actor, userId: "different-admin" },
    { ...actor, credentialVersion: actor.credentialVersion + 1 },
  ])(
    "rejects absent or changed access after factor verification",
    async (confirmed) => {
      mocks.getAccess
        .mockResolvedValueOnce(actor)
        .mockResolvedValueOnce(confirmed);
      await expect(verifyMfa(code, false)).rejects.toThrow("invalidMfaCode");
      expect(mocks.failure).toHaveBeenCalledWith("mfa.verification_failed");
      expect(mocks.complete).not.toHaveBeenCalled();
    },
  );

  it("rejects replayed factor proofs", async () => {
    mocks.recordTotp.mockResolvedValueOnce(false);
    await expect(verifyMfa(code, false)).rejects.toThrow("invalidMfaCode");
    expect(mocks.complete).not.toHaveBeenCalled();
    expect(mocks.removeCookie).not.toHaveBeenCalled();
  });
});
