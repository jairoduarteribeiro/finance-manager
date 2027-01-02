import type { FormState } from "./components";
import { isFormErrorCode, type FormErrorCode } from "./messages";

const FETCH_TIMEOUT_MS = 15_000;

export function parseCodesResponse(
  data: unknown,
  fallback: FormErrorCode,
): FormState {
  if (!data || typeof data !== "object") return { error: fallback };
  if ("codes" in data && Array.isArray(data.codes)) {
    const codes = data.codes.filter(
      (item): item is string => typeof item === "string" && item.length > 0,
    );
    return codes.length > 0 ? { codes } : { error: fallback };
  }
  if ("error" in data && isFormErrorCode(data.error)) {
    return { error: data.error };
  }
  return { error: fallback };
}

export async function postForCodes(input: {
  url: string;
  body?: string;
  fallback: FormErrorCode;
}): Promise<FormState> {
  try {
    const response = await fetch(input.url, {
      method: "POST",
      body: input.body,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return { error: input.fallback };
    }
    const data: unknown = await response.json();
    const parsed = parseCodesResponse(data, input.fallback);
    if (!response.ok && parsed.codes) return { error: input.fallback };
    return parsed;
  } catch {
    return { error: "connectionFailed" };
  }
}
