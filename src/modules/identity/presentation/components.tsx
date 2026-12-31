"use client";

import Link from "next/link";
import { useActionState, useId, type ReactNode } from "react";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";

export type FormState = {
  error?: FormErrorCode;
  password?: string;
  codes?: string[];
  qr?: string;
  setupKey?: string;
};
type Action = (state: FormState, data: FormData) => Promise<FormState>;

export function Panel(props: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel" aria-labelledby="panel-title">
      <h1 id="panel-title">{props.title}</h1>
      {props.description && <p className="description">{props.description}</p>}
      {props.children}
    </section>
  );
}

export function Field(props: {
  label: string;
  name: string;
  autoComplete?: string;
  type?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{props.label}</label>
      <input
        id={id}
        required
        name={props.name}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        inputMode={
          props.autoComplete === "one-time-code" ? "numeric" : undefined
        }
        aria-describedby={props.hint ? `${id}-hint` : undefined}
      />
      {props.hint && <small id={`${id}-hint`}>{props.hint}</small>}
    </div>
  );
}

export function IdentityForm(props: {
  action: Action;
  children: ReactNode;
  label: string;
  secondary?: boolean;
  reverifyHref?: string;
}) {
  const { admin, common, errors } = useMessages();
  const [state, submit, pending] = useActionState(props.action, {});
  return (
    <form className="identity-form" action={submit}>
      {props.children}
      {state.error && (
        <p role="alert" className="form-error">
          {errors[state.error]}
          {state.error === "secondFactorRequired" && props.reverifyHref && (
            <>
              {" "}
              <Link className="text-link" href={props.reverifyHref}>
                {admin.verify}
              </Link>
            </>
          )}
        </p>
      )}
      {state.password && (
        <div role="status" className="notice">
          <strong>{common.temporaryPassword}</strong>
          <p>{common.temporaryPasswordInstructions}</p>
          <code className="secret">{state.password}</code>
        </div>
      )}
      <button
        className={props.secondary ? "button secondary" : "button"}
        type="submit"
        disabled={pending}
      >
        {pending ? common.pending : props.label}
      </button>
    </form>
  );
}

export function LoginFields() {
  const { common } = useMessages();
  return (
    <>
      <Field label={common.username} name="username" autoComplete="username" />
      <Field
        label={common.password}
        name="password"
        type="password"
        autoComplete="current-password"
      />
    </>
  );
}

export function CodeField() {
  const { mfa } = useMessages();
  return <Field label={mfa.code} name="code" autoComplete="one-time-code" />;
}
