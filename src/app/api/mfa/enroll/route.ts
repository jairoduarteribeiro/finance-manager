import { publicIdentityError, verifyMfa } from "@/modules/identity/composition";
import type { FormErrorCode } from "@/modules/identity/presentation/messages";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL ?? request.url).origin
  ) {
    return result({ error: "invalidOrigin" }, FORBIDDEN);
  }
  try {
    const code = await request.text();
    if (!/^\d{6}$/.test(code)) {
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
