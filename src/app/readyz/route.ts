import { databaseReady } from "@/modules/identity/composition";

export async function GET() {
  const headers = { "cache-control": "no-store" };
  try {
    await databaseReady();
    return new Response("finance-manager-ready", { headers });
  } catch {
    return new Response("unavailable", { status: 503, headers });
  }
}
