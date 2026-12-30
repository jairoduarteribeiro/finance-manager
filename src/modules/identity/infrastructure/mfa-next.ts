import { cookies, headers } from "next/headers";
import { toDataURL } from "qrcode";

import { normalizePassword, validPassword } from "../domain/policy";
import { IdentityError } from "../application/error";
import { auth, withCredentialVersion } from "./auth";
import { attempt, clearAttempts, recordFailure, recordTotp } from "./attempts";
import { LOGIN_ERROR } from "./login";
import { completeMfa, enrollmentAllowed, readChallenge } from "./mfa";
import { getAccess } from "./sessions";

export const CHALLENGE_COOKIE = "finance_mfa";

export async function beginMfa(password: string) {
  const value = normalizePassword(password);
  if (!validPassword(value)) throw new IdentityError("Confira a senha atual.");
  const request = await headers();
  const actor = await getAccess(request);
  if (!actor || !(await enrollmentAllowed(actor)))
    throw new IdentityError("Configuração indisponível.");
  if (!(await attempt("enroll", actor.userId, request)))
    throw new IdentityError(LOGIN_ERROR);
  try {
    const result = await withCredentialVersion(actor.credentialVersion, () =>
      auth().enableTwoFactor({ headers: request, body: { password: value } }),
    );
    if (result.method !== "totp") throw new Error("TOTP is required");
    const uri = new URL(result.totpURI);
    return {
      qr: await toDataURL(uri.href),
      setupKey: uri.searchParams.get("secret") ?? "",
    };
  } catch {
    await recordFailure("mfa.enrollment_failed");
    throw new IdentityError(
      "Não foi possível configurar. Confira a senha atual.",
    );
  }
}

async function proofFor(request: Headers, enrollment: boolean) {
  const actor = await getAccess(request);
  if (actor) {
    const allowed = enrollment
      ? await enrollmentAllowed(actor)
      : actor.role === "admin" && actor.twoFactorEnabled;
    if (!allowed) throw new IdentityError("Configuração indisponível.");
    return { userId: actor.userId, version: actor.credentialVersion };
  }
  if (enrollment) throw new IdentityError("Configuração indisponível.");
  const proof = readChallenge((await cookies()).get(CHALLENGE_COOKIE)?.value);
  if (!proof)
    throw new IdentityError("Entre novamente para confirmar o código.");
  return proof;
}

export async function verifyMfa(code: string, enrollment: boolean) {
  if (!/^\d{6}$/.test(code))
    throw new IdentityError("Informe o código de seis dígitos.");
  const request = await headers();
  const proof = await proofFor(request, enrollment);
  if (!(await attempt("mfa", proof.userId, request)))
    throw new IdentityError(LOGIN_ERROR);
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
    throw new IdentityError(
      "Código inválido, já usado ou expirado. Tente novamente.",
    );
  }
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
