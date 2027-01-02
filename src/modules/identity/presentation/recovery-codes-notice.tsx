"use client";

import { CheckIcon, KeyRoundIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  Alert,
  AlertDescription,
  AlertHeading,
} from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import {
  CopyButton,
  DownloadCodesButton,
  PrintCodesButton,
} from "./copy-button";
import { useMessages } from "./locale";

function CodesActionBar(props: {
  codes: string[];
  savedOnce: boolean;
  onSaved: () => void;
}) {
  const { mfa } = useMessages();
  const variant = props.savedOnce ? "outline" : "default";
  return (
    <div className="flex flex-wrap gap-2" data-print-hidden="true">
      <CopyButton
        value={props.codes.join("\n")}
        label={mfa.copyAllCodes}
        variant={variant}
      />
      <DownloadCodesButton
        codes={props.codes}
        variant={variant}
        onComplete={props.onSaved}
      />
      <PrintCodesButton onComplete={props.onSaved} />
    </div>
  );
}

function RecoveryAcknowledge(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { mfa } = useMessages();
  return (
    <label
      className="flex cursor-pointer items-start gap-2.5 text-xs text-foreground"
      data-print-hidden="true"
    >
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(event) => {
          props.onChange(event.target.checked);
        }}
        className="mt-0.5 size-4 accent-primary"
      />
      <span>{mfa.recoveryCodesAcknowledge}</span>
    </label>
  );
}

function CodesFooter(props: {
  accountLink?: ReactNode;
  canContinue: boolean;
  onDismiss?: () => void;
}) {
  const { mfa } = useMessages();
  return (
    <>
      {props.accountLink && (
        <div
          data-print-hidden="true"
          className={props.canContinue ? "" : "pointer-events-none opacity-50"}
          aria-disabled={!props.canContinue || undefined}
          inert={!props.canContinue || undefined}
        >
          {props.accountLink}
        </div>
      )}
      {props.onDismiss && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          data-print-hidden="true"
          onClick={props.onDismiss}
        >
          <CheckIcon aria-hidden />
          {mfa.recoveryCodesHide}
        </Button>
      )}
    </>
  );
}

export function RecoveryCodesNotice(props: {
  codes: string[];
  accountLink?: ReactNode;
  requireAcknowledge?: boolean;
  onDismiss?: () => void;
}) {
  const { mfa } = useMessages();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [savedOnce, setSavedOnce] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (acknowledged) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [acknowledged]);

  return (
    <div className="grid gap-4" data-print-area="recovery-codes">
      <p role="status" className="sr-only">
        {mfa.recoveryCodesStatusReady(props.codes.length)}
      </p>
      <Alert variant="warning">
        <KeyRoundIcon aria-hidden />
        <AlertDescription className="mt-0 w-full gap-3">
          <AlertHeading ref={headingRef} tabIndex={-1}>
            {mfa.recoveryCodes}
          </AlertHeading>
          <p className="m-0 text-foreground/90">
            {mfa.recoveryCodesInstructions}
          </p>
          <ol className="code-list m-0 grid list-decimal grid-cols-1 gap-1.5 rounded-md border border-border bg-card py-3 pr-3 pl-8 text-foreground">
            {props.codes.map((code) => (
              <li key={code} className="py-0.5 text-xs tabular-nums">
                <code className="font-mono text-xs font-medium break-all select-all">
                  {code}
                </code>
              </li>
            ))}
          </ol>
          <CodesActionBar
            codes={props.codes}
            savedOnce={savedOnce}
            onSaved={() => {
              setSavedOnce(true);
            }}
          />
          {props.requireAcknowledge && (
            <RecoveryAcknowledge
              checked={acknowledged}
              onChange={setAcknowledged}
            />
          )}
        </AlertDescription>
      </Alert>
      <CodesFooter
        accountLink={props.accountLink}
        canContinue={!props.requireAcknowledge || acknowledged}
        onDismiss={
          props.onDismiss
            ? () => {
                setAcknowledged(true);
                props.onDismiss?.();
              }
            : undefined
        }
      />
    </div>
  );
}
