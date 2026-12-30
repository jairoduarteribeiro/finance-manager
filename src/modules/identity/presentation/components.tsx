"use client";

import { useActionState, useId, type ReactNode } from "react";

export type FormState = {
  error?: string;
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
}) {
  const [state, submit, pending] = useActionState(props.action, {});
  return (
    <form className="identity-form" action={submit}>
      {props.children}
      {state.error && (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      )}
      {state.password && (
        <div role="status" className="notice">
          <strong>Senha temporária</strong>
          <p>
            Copie agora e entregue por um canal privado. A senha expira em 24
            horas.
          </p>
          <code className="secret">{state.password}</code>
        </div>
      )}
      <button
        className={props.secondary ? "button secondary" : "button"}
        type="submit"
        disabled={pending}
      >
        {pending ? "Aguarde…" : props.label}
      </button>
    </form>
  );
}

export function LoginFields() {
  return (
    <>
      <Field label="Nome de usuário" name="username" autoComplete="username" />
      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
      />
    </>
  );
}

export function CodeField() {
  return (
    <Field
      label="Código do autenticador"
      name="code"
      autoComplete="one-time-code"
    />
  );
}
