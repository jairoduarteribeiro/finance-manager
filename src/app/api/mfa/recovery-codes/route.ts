import {
  publicIdentityError,
  regenerateRecoveryCodes,
} from "@/modules/identity/composition";
import type { FormErrorCode } from "@/modules/identity/presentation/messages";

const OK = 200;
const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

function errorStatus(code: FormErrorCode | undefined) {
  if (code === "signInRequired") return UNAUTHORIZED;
  if (code === "secondFactorRequired") return FORBIDDEN;
  return BAD_REQUEST;
}

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL ?? request.url).origin
  ) {
    return result({ error: "invalidOrigin" }, FORBIDDEN);
  }
  try {
    const codes = await regenerateRecoveryCodes();
    return result({ codes }, OK);
  } catch (error) {
    const code = publicIdentityError(error);
    return result({ error: code ?? "recoveryCodesFailed" }, errorStatus(code));
  }
}

function result(
  body: { error: FormErrorCode } | { codes: string[] },
  status: number,
) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}
