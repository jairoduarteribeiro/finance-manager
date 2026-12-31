import { publicIdentityError, verifyMfa } from "@/modules/identity/composition";
import type { FormErrorCode } from "@/modules/identity/presentation/messages";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const MFA_CODE_BYTES = 6;

async function readCode(request: Request): Promise<string | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(MFA_CODE_BYTES);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > MFA_CODE_BYTES) {
        await reader.cancel();
        return null;
      }
      buffer.set(value, offset);
      offset += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  return offset === MFA_CODE_BYTES ? new TextDecoder().decode(buffer) : null;
}

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL ?? request.url).origin
  ) {
    return result({ error: "invalidOrigin" }, FORBIDDEN);
  }
  try {
    const code = await readCode(request);
    if (!code || !/^\d{6}$/.test(code)) {
      return result({ error: "mfaCodeMustHaveSixDigits" }, BAD_REQUEST);
    }
    const codes = await verifyMfa(code, true);
    return result({ codes }, OK);
  } catch (error) {
    return result(
      {
        error: publicIdentityError(error) ?? "mfaConfirmationFailed",
      },
      BAD_REQUEST,
    );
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
