import type { FormAction, FormState } from "./components";
import type { FormErrorCode } from "./messages";

const OTP_DIGITS = 6;

function isRedirectError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("digest" in error)) {
    return false;
  }
  return (
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT;")
  );
}

function isOtpInput(input: HTMLInputElement) {
  return (
    input.getAttribute("autocomplete") === "one-time-code" ||
    input.getAttribute("inputmode") === "numeric"
  );
}

function inputError(input: HTMLInputElement): FormErrorCode | null {
  if (input.type === "hidden" || input.disabled) return null;
  const otp = isOtpInput(input);
  if (input.value.trim().length === 0)
    return otp ? "mfaCodeMustHaveSixDigits" : "fieldRequired";
  if (otp && input.value.replace(/\D/g, "").length !== OTP_DIGITS)
    return "mfaCodeMustHaveSixDigits";
  return null;
}

export function validateRequiredFields(
  form: HTMLFormElement,
): FormErrorCode | null {
  for (const input of form.querySelectorAll<HTMLInputElement>(
    "input[required]",
  )) {
    const error = inputError(input);
    if (error) {
      input.focus();
      return error;
    }
  }
  return null;
}

export async function runFormAction(
  action: FormAction,
  prev: FormState,
  data: FormData,
): Promise<FormState> {
  const submitCount = (prev.submitCount ?? 0) + 1;
  try {
    return { ...(await action(prev, data)), submitCount };
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const username = data.get("username");
    return {
      error: "connectionFailed",
      submitCount,
      ...(typeof username === "string" ? { values: { username } } : {}),
    };
  }
}

export function resolveVisibleError(input: {
  clientError?: FormErrorCode;
  serverError?: FormErrorCode;
  hiddenCount: number | null;
  submitCount?: number;
}) {
  if (input.clientError) return input.clientError;
  return input.serverError && input.hiddenCount !== input.submitCount
    ? input.serverError
    : undefined;
}
