import { cookies, headers } from "next/headers";
import { toDataURL } from "qrcode";

import {
  normalizePassword,
  normalizeTotpCode,
  validPassword,
  validTotpCode,
} from "../domain/policy";
import { IdentityError } from "../application/error";
import { auth, withCredentialVersion } from "./auth";
import {
  attempt,
  clearAttempts,
  recordFailure,
  recordTotp,
  withMfaLock,
} from "./attempts";
import {
  completeMfa,
  enrollmentAllowed,
  issueRecoveryCodes,
  readChallenge,
} from "./mfa";
import { getAccess } from "./sessions";

export const CHALLENGE_COOKIE = "finance_mfa";
const QR_WIDTH = 384;
const QR_MARGIN = 2;

export async function hasActiveChallenge() {
  return Boolean(readChallenge((await cookies()).get(CHALLENGE_COOKIE)?.value));
}

export async function beginMfa(password: string) {
  const value = normalizePassword(password);
  if (!validPassword(value)) throw new IdentityError("invalidCurrentPassword");
  const request = await headers();
  const actor = await getAccess(request);
  if (!actor) throw new IdentityError("mfaSetupUnavailable");
  const locked = await withMfaLock(actor.userId, async () => {
    if (!(await enrollmentAllowed(actor)))
      throw new IdentityError("mfaSetupUnavailable");
    if (!(await attempt("enroll", actor.userId, request)))
      throw new IdentityError("tryAgainLater");
    try {
      const result = await withCredentialVersion(actor.credentialVersion, () =>
        auth().enableTwoFactor({ headers: request, body: { password: value } }),
      );
      if (result.method !== "totp") throw new Error("TOTP is required");
      const uri = new URL(result.totpURI);
      return {
        qr: await toDataURL(uri.href, { width: QR_WIDTH, margin: QR_MARGIN }),
        setupKey: uri.searchParams.get("secret") ?? "",
        totpUri: uri.href,
      };
    } catch {
      await recordFailure("mfa.enrollment_failed");
      throw new IdentityError("mfaSetupFailed");
    }
  });
  if (!locked.acquired) throw new IdentityError("tryAgainLater");
  return locked.value;
}

async function actorAllowed(
  actor: NonNullable<Awaited<ReturnType<typeof getAccess>>>,
  enrollment: boolean,
) {
  if (enrollment) return enrollmentAllowed(actor);
  return actor.twoFactorEnabled && !actor.mfaRecoveryUntil;
}

async function proofFor(request: Headers, enrollment: boolean) {
  const actor = await getAccess(request);
  if (actor) {
    if (!(await actorAllowed(actor, enrollment)))
      throw new IdentityError("mfaSetupUnavailable");
    return { userId: actor.userId, version: actor.credentialVersion };
  }
  if (enrollment) throw new IdentityError("mfaSetupUnavailable");
  const proof = readChallenge((await cookies()).get(CHALLENGE_COOKIE)?.value);
  if (!proof) throw new IdentityError("mfaSignInRequired");
  return proof;
}

export async function verifyMfa(rawCode: string, enrollment: boolean) {
  const code = normalizeTotpCode(rawCode);
  if (!validTotpCode(code)) throw new IdentityError("mfaCodeMustHaveSixDigits");
  const request = await headers();
  const proof = await proofFor(request, enrollment);
  const locked = await withMfaLock(proof.userId, async () => {
    if (!(await attempt("mfa", proof.userId, request)))
      throw new IdentityError("tryAgainLater");
    try {
      await withCredentialVersion(proof.version, () =>
        auth().verifyTOTP({
          headers: request,
          body: { code, trustDevice: false },
        }),
      );
      return await finishMfa({ ...proof, code, enrollment });
    } catch {
      await recordFailure("mfa.verification_failed");
      throw new IdentityError("invalidMfaCode");
    }
  });
  if (!locked.acquired) throw new IdentityError("tryAgainLater");
  return locked.value;
}

export async function regenerateRecoveryCodes() {
  const request = await headers();
  const session = await auth().getSession({ headers: request });
  const actor = await getAccess(request);
  if (!session || !actor) throw new IdentityError("signInRequired");
  return issueRecoveryCodes({ access: actor, token: session.session.token });
}

async function finishMfa(input: {
  userId: string;
  version: number;
  code: string;
  enrollment: boolean;
}) {
  const jar = await cookies();
  const incoming = new Headers({ cookie: jar.toString() });
  const session = await auth().getSession({ headers: incoming });
  const confirmed = await getAccess(incoming);
  if (
    !session ||
    !confirmed ||
    confirmed.userId !== input.userId ||
    confirmed.credentialVersion !== input.version
  ) {
    throw new Error("Session changed");
  }
  if (!(await recordTotp(input.userId, input.code)))
    throw new Error("Code already used");
  const codes = await completeMfa({
    access: confirmed,
    token: session.session.token,
    enrollment: input.enrollment,
  });
  jar.delete(CHALLENGE_COOKIE);
  await clearAttempts("mfa", input.userId);
  return codes;
}
