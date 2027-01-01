"use client";

import { KeyRoundIcon, Loader2Icon } from "lucide-react";
import { useActionState, useRef, type ReactNode } from "react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import type { FormState } from "./components";
import { ConfirmSubmitButton } from "./confirm-dialog";
import { CopyButton, DownloadCodesButton } from "./copy-button";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { isFormErrorCode, type FormErrorCode } from "./messages";

export function parseCodesResponse(
  data: unknown,
  fallback: FormErrorCode,
): FormState {
  if (!data || typeof data !== "object") return { error: fallback };
  if ("codes" in data && Array.isArray(data.codes)) {
    return {
      codes: data.codes.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }
  if ("error" in data && isFormErrorCode(data.error))
    return { error: data.error };
  return { error: fallback };
}

export function RecoveryCodesNotice(props: {
  codes: string[];
  accountLink?: ReactNode;
}) {
  const { mfa } = useMessages();
  return (
    <div className="grid gap-4">
      <Alert role="status">
        <KeyRoundIcon aria-hidden />
        <AlertDescription className="mt-0 w-full">
          <AlertTitle>{mfa.recoveryCodes}</AlertTitle>
          <p className="m-0 text-muted-foreground">
            {mfa.recoveryCodesInstructions}
          </p>
          <ul className="code-list m-0 grid list-none grid-cols-1 gap-1.5 rounded-md border border-border bg-card p-3 sm:grid-cols-2">
            {props.codes.map((code) => (
              <li key={code}>
                <code className="font-mono text-xs font-medium">{code}</code>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <CopyButton
              value={props.codes.join("\n")}
              label={mfa.copyAllCodes}
            />
            <DownloadCodesButton codes={props.codes} />
          </div>
        </AlertDescription>
      </Alert>
      {props.accountLink}
    </div>
  );
}

export function IssueRecoveryCodes(props: {
  url: string;
  label: string;
  description?: string;
  accountLink?: ReactNode;
  reverifyHref?: string;
  secondary?: boolean;
  confirm?: {
    title: string;
    description: string;
    label: string;
  };
}) {
  const { mfa } = useMessages();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(
    async (): Promise<FormState> => {
      try {
        const response = await fetch(props.url, { method: "POST" });
        const data: unknown = await response.json();
        return parseCodesResponse(data, "recoveryCodesFailed");
      } catch {
        return { error: "connectionFailed" };
      }
    },
    {},
  );

  if (state.codes) {
    return (
      <RecoveryCodesNotice
        codes={state.codes}
        accountLink={props.accountLink}
      />
    );
  }

  return (
    <form ref={formRef} action={submit} className="grid gap-3">
      {props.description && (
        <p className="m-0 text-sm text-muted-foreground">{props.description}</p>
      )}
      {state.error && (
        <FormErrorAlert error={state.error} reverifyHref={props.reverifyHref} />
      )}
      {props.confirm ? (
        <ConfirmSubmitButton
          label={props.label}
          pendingLabel={mfa.generatingRecoveryCodes}
          pending={pending}
          confirmTitle={props.confirm.title}
          confirmDescription={props.confirm.description}
          confirmLabel={props.confirm.label}
          onConfirm={() => {
            formRef.current?.requestSubmit();
          }}
        />
      ) : (
        <Button
          variant={props.secondary ? "outline" : "default"}
          disabled={pending}
        >
          {pending && (
            <Loader2Icon
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          )}
          {pending ? mfa.generatingRecoveryCodes : props.label}
        </Button>
      )}
    </form>
  );
}

export function RecoveryCodesCard(props: {
  headingId: string;
  reverifyHref?: string;
}) {
  const { mfa } = useMessages();
  return (
    <Card aria-labelledby={props.headingId}>
      <CardHeader>
        <CardTitle id={props.headingId} className="flex items-center gap-2">
          <KeyRoundIcon className="size-5 text-muted-foreground" aria-hidden />
          {mfa.recoveryCodesTitle}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <IssueRecoveryCodes
          url="/api/mfa/recovery-codes"
          label={mfa.regenerateRecoveryCodes}
          description={mfa.recoveryCodesDescription}
          reverifyHref={props.reverifyHref}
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
