import { describe, expect, it } from "vitest";
import {
  ADMIN_FRESH,
  ADMIN_IDLE,
  SESSION_MAX,
  USER_IDLE,
} from "@/modules/identity/domain/policy";
import {
  destination,
  expired,
  freshAdministrator,
  type Access,
} from "@/modules/identity/application/access";

const now = new Date("2026-01-01T10:00:00Z");
const before = (milliseconds: number) => new Date(now.getTime() - milliseconds);

const admin: Access = {
  sessionId: "session",
  userId: "admin",
  name: "Admin",
  credentialVersion: 0,
  role: "admin",
  createdAt: now,
  lastActivityAt: now,
  temporaryPasswordUntil: null,
  twoFactorEnabled: true,
  mfaVerifiedAt: now,
};

describe("session expiration", () => {
  it.each([
    ["admin", ADMIN_IDLE],
    ["user", USER_IDLE],
  ] as const)("expires %s at the idle boundary", (role, idle) => {
    expect(
      expired({ ...admin, role, lastActivityAt: before(idle - 1) }, now),
    ).toBe(false);
    expect(expired({ ...admin, role, lastActivityAt: before(idle) }, now)).toBe(
      true,
    );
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
    [{ role: "user", twoFactorEnabled: false }, "/financial-workspace"],
    [{ twoFactorEnabled: false }, "/setup-mfa"],
    [{ mfaVerifiedAt: null }, "/verify-mfa"],
    [{}, "/admin"],
  ] satisfies [Partial<Access>, string][])(
    "routes %j to %s",
    (overrides, path) => {
      expect(destination({ ...admin, ...overrides }, now)).toBe(path);
    },
  );

  it("requires a fresh admin factor for sensitive actions", () => {
    expect(freshAdministrator({ ...admin, role: "user" }, now)).toBe(false);
    expect(freshAdministrator({ ...admin, mfaVerifiedAt: null }, now)).toBe(
      false,
    );
    expect(
      freshAdministrator({ ...admin, mfaVerifiedAt: before(ADMIN_FRESH) }, now),
    ).toBe(false);
    expect(
      freshAdministrator(
        { ...admin, mfaVerifiedAt: before(ADMIN_FRESH - 1) },
        now,
      ),
    ).toBe(true);
  });
});
