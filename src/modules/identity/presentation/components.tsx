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
import {
  resolveVisibleError,
  runFormAction,
  validateRequiredFields,
} from "./form-submit";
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

function useIdentitySubmit(action: FormAction) {
  const [hiddenCount, setHiddenCount] = useState<number | null>(null);
  const [clientError, setClientError] = useState<FormErrorCode>();
  const [clientCount, setClientCount] = useState(0);
  const [state, submit, pending] = useActionState(
    (prev: FormState, data: FormData) => runFormAction(action, prev, data),
    {},
  );
  const activeError = resolveVisibleError({
    clientError,
    serverError: state.error,
    hiddenCount,
    submitCount: state.submitCount,
  });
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
  const onFieldChange = () => {
    setClientError(undefined);
    if (state.error && state.submitCount !== undefined) {
      setHiddenCount(state.submitCount);
    }
  };
  return {
    state,
    submit,
    pending,
    activeError,
    focusSignal: clientError ? clientCount : state.submitCount,
    handleSubmit,
    onFieldChange,
  };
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
  const form = useIdentitySubmit(props.action);
  return (
    <form
      noValidate
      aria-busy={form.pending || undefined}
      className="grid gap-4"
      action={form.submit}
      onSubmit={form.handleSubmit}
    >
      <FormErrorProvider
        error={form.activeError}
        errorId={errorId}
        values={form.state.values}
        onFieldChange={form.onFieldChange}
      >
        {props.children}
      </FormErrorProvider>
      {form.activeError && (
        <FormErrorAlert
          id={errorId}
          focusSignal={form.focusSignal}
          error={form.activeError}
          reverifyHref={props.reverifyHref}
          onReverify={props.onReverify}
        />
      )}
      {form.state.password && (
        <TemporaryPasswordNotice password={form.state.password} />
      )}
      <SubmitButton
        label={props.label}
        busyLabel={props.pendingLabel ?? common.pending}
        pending={form.pending}
        secondary={props.secondary}
      />
    </form>
  );
}
