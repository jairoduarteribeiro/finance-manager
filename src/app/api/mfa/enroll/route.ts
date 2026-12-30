import { publicIdentityError, verifyMfa } from "@/modules/identity/composition";

const OK = 200;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !==
    new URL(process.env.BETTER_AUTH_URL ?? request.url).origin
  ) {
    return result({ error: "Origem inválida." }, FORBIDDEN);
  }
  try {
    const code = await request.text();
    if (!/^\d{6}$/.test(code)) {
      return result(
        { error: "Informe o código de seis dígitos." },
        BAD_REQUEST,
      );
    }
    const codes = await verifyMfa(code, true);
    return result({ codes }, OK);
  } catch (error) {
    return result(
      {
        error:
          publicIdentityError(error) ??
          "Não foi possível confirmar o autenticador.",
      },
      BAD_REQUEST,
    );
  }
}

function result(body: { error: string } | { codes: string[] }, status: number) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}
