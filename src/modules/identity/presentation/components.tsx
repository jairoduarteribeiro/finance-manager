"use client";

import { Loader2Icon, LockIcon, UserIcon } from "lucide-react";
import { useActionState, useId, type ReactNode } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import {
  FormErrorProvider,
  mergeDescribedBy,
  useFieldError,
} from "./form-error";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";
import { PasswordInput } from "./password-input";

export type FormState = {
  error?: FormErrorCode;
  password?: string;
  codes?: string[];
  qr?: string;
  setupKey?: string;
  values?: Record<string, string>;
};

export type FormAction = (
  state: FormState,
  data: FormData,
) => Promise<FormState>;

export function Field(props: {
  label: string;
  name: string;
  autoComplete?: string;
  type?: string;
  hint?: string;
  placeholder?: string;
  defaultValue?: string;
  icon?: ReactNode;
}) {
  const id = useId();
  const fieldError = useFieldError(props.name);
  const hintId = props.hint ? `${id}-hint` : undefined;
  const isPassword = props.type === "password";
  const shared = {
    id,
    required: true,
    name: props.name,
    autoComplete: props.autoComplete,
    placeholder: props.placeholder,
    defaultValue: props.defaultValue,
    "aria-invalid": fieldError.invalid || undefined,
    "aria-describedby": mergeDescribedBy(hintId, fieldError.errorId),
  };

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {props.icon}
        {props.label}
      </Label>
      {isPassword ? (
        <PasswordInput {...shared} />
      ) : (
        <Input
          {...shared}
          type={props.type ?? "text"}
          inputMode={
            props.autoComplete === "one-time-code" ? "numeric" : undefined
          }
        />
      )}
      {props.hint && (
        <small
          id={hintId}
          className="text-xs font-normal text-muted-foreground"
        >
          {props.hint}
        </small>
      )}
    </div>
  );
}

export function IdentityForm(props: {
  action: FormAction;
  children: ReactNode;
  label: string;
  secondary?: boolean;
  reverifyHref?: string;
}) {
  const { common } = useMessages();
  const errorId = useId();
  const [state, submit, pending] = useActionState(props.action, {});
  return (
    <form className="grid gap-4" action={submit}>
      <FormErrorProvider error={state.error} errorId={errorId}>
        {props.children}
      </FormErrorProvider>
      {state.error && (
        <FormErrorAlert
          id={errorId}
          error={state.error}
          reverifyHref={props.reverifyHref}
        />
      )}
      {state.password && <TemporaryPasswordNotice password={state.password} />}
      <Button
        variant={props.secondary ? "outline" : "default"}
        type="submit"
        disabled={pending}
        className="w-full"
      >
        {pending && (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        )}
        {pending ? common.pending : props.label}
      </Button>
    </form>
  );
}

export function LoginFields(props: { defaultUsername?: string }) {
  const { common } = useMessages();
  return (
    <>
      <Field
        label={common.username}
        name="username"
        autoComplete="username"
        placeholder={common.usernamePlaceholder}
        defaultValue={props.defaultUsername}
        icon={
          <UserIcon className="size-3.5 text-muted-foreground" aria-hidden />
        }
      />
      <Field
        label={common.password}
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder={common.passwordPlaceholder}
        icon={
          <LockIcon className="size-3.5 text-muted-foreground" aria-hidden />
        }
      />
    </>
  );
}
