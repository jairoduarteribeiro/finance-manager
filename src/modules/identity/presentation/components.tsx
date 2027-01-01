"use client";

import { Loader2Icon, LockIcon, UserIcon } from "lucide-react";
import { useActionState, useId, type ReactNode } from "react";

import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";
import { OtpField } from "./otp-field";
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

export function Panel(props: {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <Card
      aria-labelledby={titleId}
      className={props.className ?? "w-full max-w-[29rem]"}
    >
      <CardHeader>
        <CardTitle id={titleId}>{props.title}</CardTitle>
        {props.description && (
          <CardDescription>{props.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>{props.children}</CardContent>
    </Card>
  );
}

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
  const isPassword = props.type === "password";
  const shared = {
    id,
    required: true,
    name: props.name,
    autoComplete: props.autoComplete,
    placeholder: props.placeholder,
    defaultValue: props.defaultValue,
    "aria-describedby": props.hint ? `${id}-hint` : undefined,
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
          id={`${id}-hint`}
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
  const [state, submit, pending] = useActionState(props.action, {});
  return (
    <form className="grid gap-4" action={submit}>
      {props.children}
      {state.error && (
        <FormErrorAlert error={state.error} reverifyHref={props.reverifyHref} />
      )}
      {state.password && <TemporaryPasswordNotice password={state.password} />}
      <Button
        variant={props.secondary ? "outline" : "default"}
        type="submit"
        disabled={pending}
        className="w-full"
      >
        {pending && <Loader2Icon className="size-4 animate-spin" aria-hidden />}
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

export function CodeField() {
  return <OtpField />;
}
