"use client";

import { Loader2Icon } from "lucide-react";
import {
  useActionState,
  useId,
  useState,
  type ReactNode,
  type SubmitEvent,
} from "react";

import { Button } from "@/shared/presentation/ui/button";
import { Field, LoginFields } from "./fields";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";

export { Field, LoginFields };

export type FormState = {
  error?: FormErrorCode;
  password?: string;
  codes?: string[];
  qr?: string;
  setupKey?: string;
  totpUri?: string;
  values?: Record<string, string>;
  verified?: boolean;
  verifiedUntil?: string;
  createdAccount?: { name: string; username: string };
  resetKind?: "password" | "mfa";
  submitCount?: number;
};

export type FormAction = (
  state: FormState,
  data: FormData,
) => Promise<FormState>;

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

function inputError(input: HTMLInputElement): FormErrorCode | null {
  if (input.type === "hidden" || input.disabled) return null;
  if (input.value.trim().length === 0)
    return input.name === "code" ? "mfaCodeMustHaveSixDigits" : "fieldRequired";
  if (
    input.name === "code" &&
    input.value.replace(/\D/g, "").length !== OTP_DIGITS
  )
    return "mfaCodeMustHaveSixDigits";
  return null;
}

function validateRequiredFields(form: HTMLFormElement): FormErrorCode | null {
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

async function runAction(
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

function SubmitButton(props: {
  label: string;
  busyLabel: string;
  pending: boolean;
  secondary?: boolean;
}) {
  return (
    <>
      <Button
        variant={props.secondary ? "outline" : "default"}
        type="submit"
        aria-disabled={props.pending}
        className="w-full"
      >
        {props.pending && (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        )}
        {props.pending ? props.busyLabel : props.label}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {props.pending ? props.busyLabel : ""}
      </span>
    </>
  );
}

function resolveVisibleError(input: {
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

export function IdentityForm(props: {
  action: FormAction;
  children: ReactNode;
  label: string;
  pendingLabel?: string;
  secondary?: boolean;
  reverifyHref?: string;
  onReverify?: () => void;
}) {
  const { common } = useMessages();
  const errorId = useId();
  const [hiddenCount, setHiddenCount] = useState<number | null>(null);
  const [clientError, setClientError] = useState<FormErrorCode>();
  const [clientCount, setClientCount] = useState(0);
  const [state, submit, pending] = useActionState(
    (prev: FormState, data: FormData) => runAction(props.action, prev, data),
    {},
  );
  const activeError = resolveVisibleError({
    clientError,
    serverError: state.error,
    hiddenCount,
    submitCount: state.submitCount,
  });
  const focusSignal = clientError ? clientCount : state.submitCount;
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    if (pending) {
      event.preventDefault();
      return;
    }
    const validationError = validateRequiredFields(event.currentTarget);
    if (validationError) {
      event.preventDefault();
      setClientError(validationError);
      setClientCount((count) => count + 1);
      return;
    }
    setClientError(undefined);
    setHiddenCount(null);
  };
  return (
    <form
      noValidate
      aria-busy={pending || undefined}
      className="grid gap-4"
      action={submit}
      onSubmit={handleSubmit}
    >
      <FormErrorProvider
        error={activeError}
        errorId={errorId}
        values={state.values}
        onFieldChange={() => {
          setClientError(undefined);
          if (state.error && state.submitCount !== undefined) {
            setHiddenCount(state.submitCount);
          }
        }}
      >
        {props.children}
      </FormErrorProvider>
      {activeError && (
        <FormErrorAlert
          id={errorId}
          focusSignal={focusSignal}
          error={activeError}
          reverifyHref={props.reverifyHref}
          onReverify={props.onReverify}
        />
      )}
      {state.password && <TemporaryPasswordNotice password={state.password} />}
      <SubmitButton
        label={props.label}
        busyLabel={props.pendingLabel ?? common.pending}
        pending={pending}
        secondary={props.secondary}
      />
    </form>
  );
}
