"use client";

import { useActionState, type ReactNode } from "react";
import { CodeField, Field, type FormState } from "./components";
import { useMessages } from "./locale";
import { isFormErrorCode } from "./messages";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

export function SetupMfa(props: {
  begin: Action;
  finish?: Action;
  finishUrl?: string;
  accountLink?: ReactNode;
  configured?: boolean;
}) {
  const { common, errors, mfa } = useMessages();
  const [setup, begin, starting] = useActionState(props.begin, {});
  const finishAction = props.finish ?? bindSetup(props.finishUrl);
  const [done, finish, verifying] = useActionState(finishAction, {});
  if (done.codes)
    return (
      <div className="notice" role="status">
        <strong>{mfa.recoveryCodes}</strong>
        <p>{mfa.recoveryCodesInstructions}</p>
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
    return (
      <p>
        {mfa.configured} {props.accountLink}
      </p>
    );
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
        label={common.currentPassword}
        name="password"
        type="password"
        autoComplete="current-password"
      />
      {setup.error && (
        <p role="alert" className="form-error">
          {errors[setup.error]}
        </p>
      )}
      <button className="button" disabled={starting}>
        {starting ? mfa.preparing : mfa.configure}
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
  const { errors, mfa } = useMessages();
  return (
    <form action={props.submit} className="identity-form">
      <p>{mfa.qrInstructions}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- Local in-memory QR code containing the enrollment secret. */}
      <img
        className="qr"
        src={props.setup.qr}
        alt={mfa.qrAlt}
        width={192}
        height={192}
      />
      <code className="secret">{props.setup.setupKey}</code>
      <CodeField />
      {props.done.error && (
        <p role="alert" className="form-error">
          {errors[props.done.error]}
        </p>
      )}
      <button className="button" disabled={props.pending}>
        {props.pending ? mfa.verifying : mfa.confirmSetup}
      </button>
    </form>
  );
}

async function confirmSetup(
  url: string | undefined,
  form: FormData,
): Promise<FormState> {
  const code = form.get("code");
  if (!url || typeof code !== "string") return { error: "mfaCodeRequired" };
  try {
    const response = await fetch(url, { method: "POST", body: code });
    const data: unknown = await response.json();
    return parseSetup(data);
  } catch {
    return { error: "connectionFailed" };
  }
}

function bindSetup(url: string | undefined): Action {
  return async (_state, form) => confirmSetup(url, form);
}

function parseSetup(data: unknown): FormState {
  if (!data || typeof data !== "object")
    return { error: "mfaConfirmationFailed" };
  if ("codes" in data && Array.isArray(data.codes)) {
    return {
      codes: data.codes.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }
  if ("error" in data && isFormErrorCode(data.error))
    return { error: data.error };
  return { error: "mfaConfirmationFailed" };
}
