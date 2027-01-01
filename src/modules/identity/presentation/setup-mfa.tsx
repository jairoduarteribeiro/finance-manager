"use client";

import { CheckCircle2Icon, Loader2Icon, LockIcon } from "lucide-react";
import { useActionState, useId, type ReactNode } from "react";

import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { Field, type FormAction, type FormState } from "./components";
import { CopyButton } from "./copy-button";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { OtpField } from "./otp-field";
import {
  IssueRecoveryCodes,
  parseCodesResponse,
  RecoveryCodesNotice,
} from "./recovery-codes";

function SetupPrompt(props: {
  setup: FormState;
  begin: (form: FormData) => void;
  starting: boolean;
}) {
  const { common, mfa } = useMessages();
  const errorId = useId();
  return (
    <form action={props.begin} className="grid gap-4">
      <FormErrorProvider error={props.setup.error} errorId={errorId}>
        <Field
          label={common.currentPassword}
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={common.currentPasswordPlaceholder}
          hint={mfa.setupPasswordHint}
          icon={
            <LockIcon className="size-3.5 text-muted-foreground" aria-hidden />
          }
        />
      </FormErrorProvider>
      {props.setup.error && (
        <FormErrorAlert id={errorId} error={props.setup.error} />
      )}
      <Button disabled={props.starting} className="w-full">
        {props.starting && (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        )}
        {props.starting ? mfa.preparing : mfa.configure}
      </Button>
    </form>
  );
}

export function SetupMfa(props: {
  begin: FormAction;
  finish?: FormAction;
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
      <div className="grid gap-4">
        <Alert variant="success" role="status">
          <CheckCircle2Icon aria-hidden />
          <AlertDescription className="mt-0">{mfa.configured}</AlertDescription>
        </Alert>
        {props.accountLink}
      </div>
    );
  if (setup.qr)
    return (
      <MfaConfirmForm
        setup={setup}
        done={done}
        submit={finish}
        pending={verifying}
      />
    );
  return <SetupPrompt setup={setup} begin={begin} starting={starting} />;
}

export function MfaConfirmForm(props: {
  setup: FormState;
  done: FormState;
  submit: (form: FormData) => void;
  pending: boolean;
}) {
  const { mfa } = useMessages();
  const errorId = useId();
  return (
    <form action={props.submit} className="grid gap-4">
      <p className="m-0 text-sm text-muted-foreground">{mfa.qrInstructions}</p>
      <div className="flex justify-center rounded-lg border border-border bg-qr-surface p-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- Local in-memory QR code containing the enrollment secret. */}
        <img
          className="qr"
          src={props.setup.qr}
          alt={mfa.qrAlt}
          width={192}
          height={192}
        />
      </div>
      {props.setup.setupKey && (
        <div className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">
            {mfa.setupKeyLabel}
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2">
            <code className="secret text-sm font-semibold">
              {props.setup.setupKey}
            </code>
            <CopyButton value={props.setup.setupKey} />
          </div>
        </div>
      )}
      <FormErrorProvider error={props.done.error} errorId={errorId}>
        <OtpField />
      </FormErrorProvider>
      {props.done.error && (
        <FormErrorAlert id={errorId} error={props.done.error} />
      )}
      <Button disabled={props.pending} className="w-full">
        {props.pending && (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        )}
        {props.pending ? mfa.verifying : mfa.confirmSetup}
      </Button>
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

function bindSetup(url: string | undefined): FormAction {
  return async (_state, form) => confirmSetup(url, form);
}
