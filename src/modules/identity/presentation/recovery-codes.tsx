"use client";

import { KeyRoundIcon, Loader2Icon, ShieldAlertIcon } from "lucide-react";
import { useActionState, useRef, useState, type ReactNode } from "react";

import { Badge } from "@/shared/presentation/ui/badge";
import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import type { FormAction, FormState } from "./components";
import { ConfirmSubmitButton } from "./confirm-dialog";
import { parseCodesResponse, postForCodes } from "./fetch-codes";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { RecentVerificationDialog } from "./recent-verification";
import { RecoveryCodesNotice } from "./recovery-codes-notice";

export { parseCodesResponse, RecoveryCodesNotice };

const LOW_RECOVERY_THRESHOLD = 2;

function IssueSubmitControl(props: {
  label: string;
  pending: boolean;
  secondary?: boolean;
  confirm?: { title: string; description: string; label: string };
  onConfirm: () => void;
}) {
  const { mfa } = useMessages();
  if (props.confirm) {
    return (
      <ConfirmSubmitButton
        label={props.label}
        pendingLabel={mfa.generatingRecoveryCodes}
        pending={props.pending}
        className="w-fit"
        confirmTitle={props.confirm.title}
        confirmDescription={props.confirm.description}
        confirmLabel={props.confirm.label}
        onConfirm={props.onConfirm}
      />
    );
  }
  return (
    <Button
      variant={props.secondary ? "outline" : "default"}
      disabled={props.pending}
      className={props.secondary ? "w-fit" : "w-full"}
    >
      {props.pending && (
        <Loader2Icon
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      )}
      {props.pending ? mfa.generatingRecoveryCodes : props.label}
    </Button>
  );
}

export function IssueRecoveryCodes(props: {
  url: string;
  label: string;
  description?: string;
  accountLink?: ReactNode;
  requireAcknowledge?: boolean;
  reverifyHref?: string;
  verifyAction?: FormAction;
  secondary?: boolean;
  confirm?: { title: string; description: string; label: string };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [state, submit, pending] = useActionState(
    async (): Promise<FormState> => {
      setDismissed(false);
      return postForCodes({ url: props.url, fallback: "recoveryCodesFailed" });
    },
    {},
  );

  if (state.codes && !dismissed) {
    return (
      <RecoveryCodesNotice
        codes={state.codes}
        accountLink={props.accountLink}
        requireAcknowledge={props.requireAcknowledge}
        onDismiss={
          props.accountLink
            ? undefined
            : () => {
                setDismissed(true);
              }
        }
      />
    );
  }

  const openVerify = props.verifyAction
    ? () => {
        setVerifyOpen(true);
      }
    : undefined;

  return (
    <>
      <form ref={formRef} action={submit} className="grid gap-3">
        {props.description && (
          <p className="m-0 text-sm text-muted-foreground">
            {props.description}
          </p>
        )}
        {state.error && (
          <FormErrorAlert
            error={state.error}
            reverifyHref={props.reverifyHref}
            onReverify={openVerify}
          />
        )}
        <IssueSubmitControl
          label={props.label}
          pending={pending}
          secondary={props.secondary}
          confirm={props.confirm}
          onConfirm={() => {
            formRef.current?.requestSubmit();
          }}
        />
      </form>
      {props.verifyAction && (
        <RecentVerificationDialog
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
          action={props.verifyAction}
          onVerified={() => {
            formRef.current?.requestSubmit();
          }}
        />
      )}
    </>
  );
}

export function RecoveryCodesCard(props: {
  headingId: string;
  reverifyHref?: string;
  verifyAction?: FormAction;
  remainingCount?: number;
}) {
  const { mfa } = useMessages();
  const isLow =
    props.remainingCount !== undefined &&
    props.remainingCount <= LOW_RECOVERY_THRESHOLD;

  return (
    <Card aria-labelledby={props.headingId}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle id={props.headingId} className="flex items-center gap-2">
            <KeyRoundIcon
              className="size-5 text-muted-foreground"
              aria-hidden
            />
            {mfa.recoveryCodesTitle}
          </CardTitle>
          {props.remainingCount !== undefined && (
            <Badge variant={isLow ? "warning" : "success"}>
              {isLow && <ShieldAlertIcon aria-hidden />}
              {mfa.recoveryCodesCountActive(props.remainingCount)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLow && (
          <p className="m-0 text-sm text-warning">
            {mfa.recoveryCodesLowWarning}
          </p>
        )}
        <IssueRecoveryCodes
          url="/api/mfa/recovery-codes"
          label={mfa.regenerateRecoveryCodes}
          description={mfa.recoveryCodesDescription}
          reverifyHref={props.reverifyHref}
          verifyAction={props.verifyAction}
          secondary
          confirm={{
            title: mfa.regenerateConfirmTitle,
            description: mfa.regenerateConfirmDescription,
            label: mfa.regenerateConfirmButton,
          }}
        />
      </CardContent>
    </Card>
  );
}
