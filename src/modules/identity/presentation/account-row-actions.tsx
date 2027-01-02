"use client";

import { KeyRoundIcon, ShieldOffIcon } from "lucide-react";
import { useState } from "react";

import type { FormAction } from "./components";
import { ConfirmSubmitButton } from "./confirm-dialog";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";
import { RecentVerificationDialog } from "./recent-verification";

type ResetKind = "password" | "mfa";
type ActiveReset = { kind: ResetKind; password: string };

function ResetButtons(props: {
  accountName: string;
  twoFactorEnabled: boolean;
  pendingKind: ResetKind | null;
  onReset: (kind: ResetKind) => void;
}) {
  const { admin } = useMessages();
  return (
    <div className="flex flex-wrap gap-2">
      <ConfirmSubmitButton
        label={admin.resetPasswordShort}
        ariaLabel={admin.resetPassword(props.accountName)}
        icon={<KeyRoundIcon className="size-3.5" aria-hidden />}
        pending={props.pendingKind === "password"}
        size="sm"
        className="w-fit"
        confirmTitle={admin.resetConfirmTitle(props.accountName)}
        confirmDescription={admin.resetConfirmDescription}
        confirmLabel={admin.resetConfirmButton}
        onConfirm={() => {
          props.onReset("password");
        }}
      />
      {props.twoFactorEnabled && (
        <ConfirmSubmitButton
          label={admin.resetMfaShort}
          ariaLabel={admin.resetMfa(props.accountName)}
          icon={<ShieldOffIcon className="size-3.5" aria-hidden />}
          pending={props.pendingKind === "mfa"}
          size="sm"
          destructive
          className="w-fit"
          confirmTitle={admin.resetMfaConfirmTitle(props.accountName)}
          confirmDescription={admin.resetMfaConfirmDescription}
          confirmLabel={admin.resetMfaConfirmButton}
          onConfirm={() => {
            props.onReset("mfa");
          }}
        />
      )}
    </div>
  );
}

function ResetFeedback(props: {
  activeReset: ActiveReset | null;
  targetLabel: string;
  error?: FormErrorCode;
  reverifyHref?: string;
  onReverify?: () => void;
  onDismiss: () => void;
}) {
  const { admin } = useMessages();
  return (
    <>
      <p role="status" className="sr-only">
        {props.activeReset ? props.targetLabel : ""}
      </p>
      {props.error && (
        <FormErrorAlert
          error={props.error}
          reverifyHref={props.reverifyHref}
          onReverify={props.onReverify}
        />
      )}
      {props.activeReset && (
        <TemporaryPasswordNotice
          password={props.activeReset.password}
          targetLabel={props.targetLabel}
          subtitle={
            props.activeReset.kind === "mfa"
              ? admin.resetMfaIssued
              : admin.resetPasswordIssued
          }
          autoFocus
          onDismiss={props.onDismiss}
        />
      )}
    </>
  );
}

function InlineVerifyModal(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action?: FormAction;
  onVerified: () => void;
}) {
  if (!props.action) return null;
  return (
    <RecentVerificationDialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      action={props.action}
      onVerified={props.onVerified}
    />
  );
}

async function executeReset(
  action: FormAction,
  accountId: string,
): Promise<{ password?: string; error?: FormErrorCode }> {
  const data = new FormData();
  data.set("userId", accountId);
  try {
    return await action({}, data);
  } catch {
    return { error: "connectionFailed" };
  }
}

export function AccountRowActions(props: {
  accountId: string;
  accountName: string;
  accountUsername: string;
  twoFactorEnabled: boolean;
  resetAction: FormAction;
  resetMfaAction: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
  onResetIssued?: (accountId: string) => void;
  onResetDismissed?: (accountId: string) => void;
}) {
  const { admin } = useMessages();
  const [activeReset, setActiveReset] = useState<ActiveReset | null>(null);
  const [error, setError] = useState<FormErrorCode>();
  const [pendingKind, setPendingKind] = useState<ResetKind | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [retryKind, setRetryKind] = useState<ResetKind | null>(null);
  const runReset = async (kind: ResetKind) => {
    setPendingKind(kind);
    setActiveReset(null);
    setError(undefined);
    const action = kind === "mfa" ? props.resetMfaAction : props.resetAction;
    const result = await executeReset(action, props.accountId);
    setPendingKind(null);
    if (result.password) {
      setActiveReset({ kind, password: result.password });
      props.onResetIssued?.(props.accountId);
      return;
    }
    if (result.error) setError(result.error);
    if (result.error === "secondFactorRequired" && props.verifyAction) {
      setRetryKind(kind);
    }
  };
  return (
    <div className="grid gap-2.5">
      <ResetButtons
        accountName={props.accountName}
        twoFactorEnabled={props.twoFactorEnabled}
        pendingKind={pendingKind}
        onReset={(kind) => {
          void runReset(kind);
        }}
      />
      <ResetFeedback
        activeReset={activeReset}
        targetLabel={admin.temporaryPasswordFor(
          props.accountName,
          props.accountUsername,
        )}
        error={error}
        reverifyHref={props.reverifyHref}
        onReverify={
          props.verifyAction
            ? () => {
                setVerifyOpen(true);
              }
            : undefined
        }
        onDismiss={() => {
          setActiveReset(null);
          props.onResetDismissed?.(props.accountId);
        }}
      />
      <InlineVerifyModal
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        action={props.verifyAction}
        onVerified={() => {
          if (!retryKind) return;
          const next = retryKind;
          setRetryKind(null);
          void runReset(next);
        }}
      />
    </div>
  );
}
