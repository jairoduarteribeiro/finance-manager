import { publicIdentityError, verifyMfa } from "@/modules/identity/composition";
import type { FormErrorCode } from "@/modules/identity/presentation/messages";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const MFA_CODE_MAX_BYTES = 16;

async function readCode(request: Request): Promise<string | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MFA_CODE_MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged).replace(/[\s-]+/g, "");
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
