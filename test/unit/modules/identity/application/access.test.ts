import { describe, expect, it } from "vitest";
import {
  ADMIN_FRESH,
  ADMIN_IDLE,
  SESSION_MAX,
  USER_IDLE,
} from "@/modules/identity/domain/policy";
import {
  canIssueRecoveryCodes,
  destination,
  destinationWithReason,
  expired,
  freshAdministrator,
  freshFactor,
  homePath,
  passwordChangeRedirect,
  recentVerificationExpiresAt,
  safeMfaNextPath,
  signInReason,
  signInReasonPath,
  verifyMfaPath,
  type SessionAccess,
} from "@/modules/identity/application/access";

const now = new Date("2026-01-01T10:00:00Z");
const before = (milliseconds: number) => new Date(now.getTime() - milliseconds);

const admin: SessionAccess = {
  sessionId: "session",
  userId: "admin",
  name: "Admin",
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

describe("session expiration", () => {
  it.each([
    ["admin", ADMIN_IDLE],
    ["user", USER_IDLE],
  ] as const)("expires %s at the idle boundary", (accessProfile, idle) => {
    expect(
      expired(
        { ...admin, accessProfile, lastActivityAt: before(idle - 1) },
        now,
      ),
    ).toBe(false);
    expect(
      expired({ ...admin, accessProfile, lastActivityAt: before(idle) }, now),
    ).toBe(true);
  });

  it("expires a restricted recovery session at its deadline", () => {
    expect(
      expired({ ...admin, mfaRecoveryUntil: new Date(now.getTime() + 1) }, now),
    ).toBe(false);
    expect(expired({ ...admin, mfaRecoveryUntil: now }, now)).toBe(true);
  });

  it("expires an active session at its absolute limit", () => {
    expect(expired({ ...admin, createdAt: before(SESSION_MAX - 1) }, now)).toBe(
      false,
    );
    expect(destination({ ...admin, createdAt: before(SESSION_MAX) }, now)).toBe(
      "/",
    );
  });
});

describe("post-login routing", () => {
  it.each([
    [
      { temporaryPasswordUntil: new Date(now.getTime() + 1) },
      "/change-password",
    ],
    [{ temporaryPasswordUntil: now }, "/"],
    [{ accessProfile: "user", twoFactorEnabled: false }, "/setup-mfa"],
    [{ accessProfile: "user", mfaVerifiedAt: null }, "/verify-mfa"],
    [{ accessProfile: "user", recoveryCodeCount: 0 }, "/setup-mfa"],
    [{ accessProfile: "user" }, "/financial-workspace"],
    [{ mfaRecoveryUntil: new Date(now.getTime() + 1) }, "/setup-mfa"],
    [{ mfaRecoveryUntil: now }, "/"],
    [{ twoFactorEnabled: false }, "/setup-mfa"],
    [{ mfaVerifiedAt: null }, "/verify-mfa"],
    [{ recoveryCodeCount: 0 }, "/setup-mfa"],
    [{}, "/admin"],
  ] satisfies [Partial<SessionAccess>, string][])(
    "routes %j to %s",
    (overrides, path) => {
      expect(destination({ ...admin, ...overrides }, now)).toBe(path);
    },
  );

  it("requires a fresh factor for sensitive actions across profiles", () => {
    expect(homePath("admin")).toBe("/admin");
    expect(homePath("user")).toBe("/financial-workspace");
    expect(freshAdministrator({ ...admin, accessProfile: "user" }, now)).toBe(
      false,
    );
    expect(freshFactor({ ...admin, accessProfile: "user" }, now)).toBe(true);
    expect(
      freshFactor(
        {
          ...admin,
          accessProfile: "user",
          mfaVerifiedAt: before(ADMIN_FRESH),
        },
        now,
      ),
    ).toBe(false);
    expect(freshAdministrator({ ...admin, mfaVerifiedAt: null }, now)).toBe(
      false,
    );
    expect(
      freshAdministrator({ ...admin, mfaVerifiedAt: before(ADMIN_FRESH) }, now),
    ).toBe(false);
    expect(freshAdministrator({ ...admin, recoveryCodeCount: 0 }, now)).toBe(
      false,
    );
    expect(canIssueRecoveryCodes({ ...admin, recoveryCodeCount: 0 }, now)).toBe(
      true,
    );
    expect(
      canIssueRecoveryCodes(
        { ...admin, accessProfile: "user", recoveryCodeCount: 0 },
        now,
      ),
    ).toBe(true);
    expect(
      canIssueRecoveryCodes(
        { ...admin, mfaRecoveryUntil: new Date(now.getTime() + 1) },
        now,
      ),
    ).toBe(false);
    expect(
      freshAdministrator(
        { ...admin, mfaVerifiedAt: before(ADMIN_FRESH - 1) },
        now,
      ),
    ).toBe(true);
  });

  it("guards voluntary and temporary password changes uniformly with MFA freshness", () => {
    const temp = new Date(now.getTime() + 1);
    const user: SessionAccess = { ...admin, accessProfile: "user" };
    expect(passwordChangeRedirect(admin, now)).toBeNull();
    expect(passwordChangeRedirect(user, now)).toBeNull();
    expect(
      passwordChangeRedirect(
        { ...admin, mfaVerifiedAt: before(ADMIN_FRESH) },
        now,
      ),
    ).toBe("/verify-mfa?next=%2Fchange-password");
    expect(
      passwordChangeRedirect(
        { ...user, mfaVerifiedAt: before(ADMIN_FRESH) },
        now,
      ),
    ).toBe("/verify-mfa?next=%2Fchange-password");
    expect(
      passwordChangeRedirect({ ...admin, temporaryPasswordUntil: now }, now),
    ).toBe("/?reason=temporary-password-expired");
    expect(
      passwordChangeRedirect({ ...admin, mfaRecoveryUntil: temp }, now),
    ).toBe("/setup-mfa");
    expect(
      destination(
        { ...admin, temporaryPasswordUntil: temp, mfaVerifiedAt: null },
        now,
      ),
    ).toBe("/verify-mfa");
    expect(
      passwordChangeRedirect({ ...user, twoFactorEnabled: false }, now),
    ).toBe("/setup-mfa");
    expect(passwordChangeRedirect({ ...user, recoveryCodeCount: 0 }, now)).toBe(
      "/setup-mfa",
    );
    expect(
      passwordChangeRedirect(
        { ...admin, temporaryPasswordUntil: temp, mfaVerifiedAt: null },
        now,
      ),
    ).toBe("/verify-mfa");
    expect(
      passwordChangeRedirect({ ...admin, temporaryPasswordUntil: temp }, now),
    ).toBeNull();
    expect(
      passwordChangeRedirect({ ...user, temporaryPasswordUntil: temp }, now),
    ).toBeNull();
  });

  it("restricts MFA next redirects to an internal allowlist", () => {
    expect(safeMfaNextPath("/change-password")).toBe("/change-password");
    expect(safeMfaNextPath("/admin")).toBe("/admin");
    expect(safeMfaNextPath("/financial-workspace")).toBe(
      "/financial-workspace",
    );
    expect(safeMfaNextPath("https://evil.example")).toBe("/access");
    expect(safeMfaNextPath("//evil.example")).toBe("/access");
    expect(safeMfaNextPath(null)).toBe("/access");
    expect(verifyMfaPath("/change-password")).toBe(
      "/verify-mfa?next=%2Fchange-password",
    );
    expect(verifyMfaPath("https://evil.example")).toBe("/verify-mfa");
  });

  it("parses sign-in reasons, includes reasons in redirects, and computes recent verification expiry", () => {
    expect(signInReason("session-expired")).toBe("session-expired");
    expect(signInReason("temporary-password-expired")).toBe(
      "temporary-password-expired",
    );
    expect(signInReason("unknown")).toBeNull();
    expect(signInReason(null)).toBeNull();
    expect(signInReasonPath("session-expired")).toBe(
      "/?reason=session-expired",
    );
    expect(
      destinationWithReason({ ...admin, createdAt: before(SESSION_MAX) }, now),
    ).toBe("/?reason=session-expired");
    expect(
      destinationWithReason({ ...admin, temporaryPasswordUntil: now }, now),
    ).toBe("/?reason=temporary-password-expired");
    expect(destinationWithReason(admin, now)).toBe("/admin");
    expect(
      recentVerificationExpiresAt({ ...admin, mfaVerifiedAt: null }),
    ).toBeNull();
    expect(recentVerificationExpiresAt(admin)).toEqual(
      new Date(now.getTime() + ADMIN_FRESH),
    );
  });
});
