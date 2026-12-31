import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MINUTE } from "@/modules/identity/domain/policy";
import {
  readChallenge,
  signChallenge,
} from "@/modules/identity/infrastructure/mfa";

beforeEach(() =>
  vi.stubEnv("BETTER_AUTH_SECRET", "synthetic-challenge-signature-fixture"),
);
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

it("validates the signed account and version only within the challenge window", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const start = Date.now();
  const proof = { userId: "test-admin", version: 3 };
  const signed = signChallenge(proof);
  expect(readChallenge(signed)).toEqual(proof);
  vi.setSystemTime(start + 5 * MINUTE - 1);
  expect(readChallenge(signed)).toEqual(proof);
  vi.setSystemTime(start + 5 * MINUTE);
  expect(readChallenge(signed)).toBeNull();
});

it("rejects malformed or altered challenges", () => {
  const challenge = signChallenge({ userId: "admin-one", version: 3 });
  expect(readChallenge(undefined)).toBeNull();
  expect(readChallenge(":3:99:secret")).toBeNull();
  expect(readChallenge("admin::99:secret")).toBeNull();
  expect(readChallenge("admin:3::secret")).toBeNull();
  expect(readChallenge("admin:3:99:")).toBeNull();
  expect(readChallenge(challenge.replace(/:[^:]+$/, ":short"))).toBeNull();
  expect(readChallenge(challenge.replace("admin-one", "admin-two"))).toBeNull();
});

it("refuses to issue a challenge without a configured signing secret", () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "");
  expect(() => signChallenge({ userId: "test-admin", version: 3 })).toThrow(
    "BETTER_AUTH_SECRET",
  );
});
