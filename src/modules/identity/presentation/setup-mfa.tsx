"use client";

import { useActionState, type ReactNode } from "react";
import { CodeField, Field, type FormState } from "./components";
import { useMessages } from "./locale";
import {
  IssueRecoveryCodes,
  parseCodesResponse,
  RecoveryCodesNotice,
} from "./recovery-codes";

type Action = (state: FormState, data: FormData) => Promise<FormState>;

function SetupPrompt(props: {
  setup: FormState;
  begin: (form: FormData) => void;
  starting: boolean;
}) {
  const { common, errors, mfa } = useMessages();
  return (
    <form action={props.begin} className="identity-form">
      <Field
        label={common.currentPassword}
        name="password"
        type="password"
        autoComplete="current-password"
      />
      {props.setup.error && (
        <p role="alert" className="form-error">
          {errors[props.setup.error]}
        </p>
      )}
      <button className="button" disabled={props.starting}>
        {props.starting ? mfa.preparing : mfa.configure}
      </button>
    </form>
  );
}

export function SetupMfa(props: {
  begin: Action;
  finish?: Action;
  finishUrl?: string;
  recoveryCodesUrl?: string;
  accountLink?: ReactNode;
  configured?: boolean;
  needsRecoveryCodes?: boolean;
}) {
  const { mfa } = useMessages();
  const [setup, begin, starting] = useActionState(props.begin, {});
  const finishAction = props.finish ?? bindSetup(props.finishUrl);
  const [done, finish, verifying] = useActionState(finishAction, {});
  if (done.codes)
    return (
      <RecoveryCodesNotice codes={done.codes} accountLink={props.accountLink} />
    );
  if (props.needsRecoveryCodes && props.recoveryCodesUrl)
    return (
      <IssueRecoveryCodes
        url={props.recoveryCodesUrl}
        label={mfa.generateRecoveryCodes}
        description={mfa.recoveryCodesPending}
        accountLink={props.accountLink}
      />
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
  return <SetupPrompt setup={setup} begin={begin} starting={starting} />;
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
    return parseCodesResponse(data, "mfaConfirmationFailed");
  } catch {
    return { error: "connectionFailed" };
  }
}

function bindSetup(url: string | undefined): Action {
  return async (_state, form) => confirmSetup(url, form);
}
