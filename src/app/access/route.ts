import { NextResponse } from "next/server";

import { resolveAccessTarget } from "@/modules/identity/composition";

const TEMPORARY_REDIRECT = 307;

export async function GET(request: Request) {
  const target = await resolveAccessTarget();
  const origin = new URL(process.env.BETTER_AUTH_URL ?? request.url).origin;
  return NextResponse.redirect(new URL(target, origin), {
    status: TEMPORARY_REDIRECT,
    headers: { "cache-control": "no-store" },
  });
}
