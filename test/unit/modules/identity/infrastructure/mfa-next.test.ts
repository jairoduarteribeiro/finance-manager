import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Access } from "@/modules/identity/application/access";
import {
  beginMfa,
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
  clear: vi.fn(),
  failure: vi.fn(),
  removeCookie: vi.fn(),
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
}));
vi.mock("@/modules/identity/infrastructure/mfa", () => ({
  completeMfa: mocks.complete,
  readChallenge: mocks.challenge,
  enrollmentAllowed: mocks.enrollmentAllowed,
}));

const now = new Date();
const actor: Access = {
  userId: "test-admin",
  sessionId: "test-session",
  credentialVersion: 3,
  name: "Test",
  role: "admin",
  createdAt: now,
  lastActivityAt: now,
  temporaryPasswordUntil: null,
  twoFactorEnabled: true,
  mfaVerifiedAt: null,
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
});

describe("Next MFA enrollment", () => {
  it("checks the password and uses the actor's current version to set up a local QR code", async () => {
    mocks.enable.mockResolvedValue({
      method: "totp",
      totpURI: "otpauth://totp/Test?secret=FIXTURE",
    });
    const data = await beginMfa(password);
    expect(data.setupKey).toBe("FIXTURE");
    expect(data.qr).toMatch(/^data:image\/png;base64,/);
    expect(mocks.withVersion).toHaveBeenCalledWith(
      actor.credentialVersion,
      expect.any(Function),
    );
    expect(mocks.enable).toHaveBeenCalledWith({
      headers: mocks.request,
      body: { password },
    });
  });

  it("rejects a weak current password, unavailable enrollment, and exhausted attempts", async () => {
    await expect(beginMfa("short")).rejects.toThrow("invalidCurrentPassword");
    mocks.getAccess.mockResolvedValueOnce(null);
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupUnavailable");
    mocks.enrollmentAllowed.mockResolvedValueOnce(false);
    await expect(beginMfa(password)).rejects.toThrow("mfaSetupUnavailable");
    mocks.attempt.mockResolvedValueOnce(false);
    await expect(beginMfa(password)).rejects.toThrow("signInFailed");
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
    await expect(verifyMfa(code, true)).resolves.toEqual([
      "synthetic-recovery-code",
    ]);
    expect(mocks.complete).toHaveBeenCalledWith({
      access: actor,
      token: "test-token",
      enrollment: true,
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
    mocks.getAccess.mockResolvedValueOnce({ ...actor, role: "user" });
    await expect(verifyMfa(code, false)).rejects.toThrow("mfaSetupUnavailable");
    mocks.attempt.mockResolvedValueOnce(false);
    await expect(verifyMfa(code, false)).rejects.toThrow("signInFailed");
    expect(mocks.verify).not.toHaveBeenCalled();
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
