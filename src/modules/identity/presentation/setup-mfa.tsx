"use client";

import { useActionState, type ReactNode } from "react";
import { CodeField, Field, type FormState } from "./components";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

export function SetupMfa(props: {
  begin: Action;
  finish?: Action;
  finishUrl?: string;
  accountLink?: ReactNode;
  configured?: boolean;
}) {
  const [setup, begin, starting] = useActionState(props.begin, {});
  const finishAction = props.finish ?? bindSetup(props.finishUrl);
  const [done, finish, verifying] = useActionState(finishAction, {});
  if (done.codes)
    return (
      <div className="notice" role="status">
        <strong>Códigos de recuperação</strong>
        <p>Guarde estes códigos offline. Cada código pode ser usado uma vez.</p>
        <ul className="code-list">
          {done.codes.map((code) => (
            <li key={code}>
              <code>{code}</code>
            </li>
          ))}
        </ul>
        {props.accountLink}
      </div>
    );
  if (props.configured)
    return <p>Seu autenticador está configurado. {props.accountLink}</p>;
  if (setup.qr)
    return (
      <ConfirmForm
        setup={setup}
        done={done}
        submit={finish}
        pending={verifying}
      />
    );
  return (
    <form action={begin} className="identity-form">
      <Field
        label="Senha atual"
        name="password"
        type="password"
        autoComplete="current-password"
      />
      {setup.error && (
        <p role="alert" className="form-error">
          {setup.error}
        </p>
      )}
      <button className="button" disabled={starting}>
        {starting ? "Preparando…" : "Configurar autenticador"}
      </button>
    </form>
  );
}

function ConfirmForm(props: {
  setup: FormState;
  done: FormState;
  submit: (form: FormData) => void;
  pending: boolean;
}) {
  return (
    <form action={props.submit} className="identity-form">
      <p>
        Escaneie o QR code no seu autenticador ou use a chave de configuração.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- Local in-memory QR code containing the enrollment secret. */}
      <img
        className="qr"
        src={props.setup.qr}
        alt="QR code de configuração do autenticador"
        width={192}
        height={192}
      />
      <code className="secret">{props.setup.setupKey}</code>
      <CodeField />
      {props.done.error && (
        <p role="alert" className="form-error">
          {props.done.error}
        </p>
      )}
      <button className="button" disabled={props.pending}>
        {props.pending ? "Verificando…" : "Confirmar configuração"}
      </button>
    </form>
  );
}

async function confirmSetup(
  url: string | undefined,
  form: FormData,
): Promise<FormState> {
  const code = form.get("code");
  if (!url || typeof code !== "string")
    return { error: "Informe o código do autenticador." };
  try {
    const response = await fetch(url, { method: "POST", body: code });
    const data: unknown = await response.json();
    return parseSetup(data);
  } catch {
    return { error: "Falha na conexão. Tente novamente." };
  }
}

function bindSetup(url: string | undefined): Action {
  return async (_state, form) => confirmSetup(url, form);
}

function parseSetup(data: unknown): FormState {
  if (!data || typeof data !== "object")
    return { error: "Não foi possível confirmar o autenticador." };
  if ("codes" in data && Array.isArray(data.codes)) {
    return {
      codes: data.codes.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }
  if ("error" in data && typeof data.error === "string")
    return { error: data.error };
  return { error: "Não foi possível confirmar o autenticador." };
}
