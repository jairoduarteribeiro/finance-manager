"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  KeyRoundIcon,
  LogInIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

import {
  Alert,
  AlertDescription,
  AlertHeading,
} from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { CopyButton } from "./copy-button";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";

const SIGN_IN_ERRORS = new Set<FormErrorCode>([
  "signInRequired",
  "mfaSignInRequired",
  "mfaSetupUnavailable",
]);

function ErrorRecoveryAction(props: {
  error: FormErrorCode;
  reverifyHref?: string;
  onReverify?: () => void;
}) {
  const { common, mfa } = useMessages();
  if (props.error === "secondFactorRequired") {
    if (props.onReverify) {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={props.onReverify}
        >
          <ShieldCheckIcon aria-hidden />
          {mfa.verify}
        </Button>
      );
    }
    if (props.reverifyHref) {
      return (
        <Button variant="outline" size="sm" asChild className="w-fit">
          <Link href={props.reverifyHref}>
            <ShieldCheckIcon aria-hidden />
            {mfa.verify}
          </Link>
        </Button>
      );
    }
  }
  if (SIGN_IN_ERRORS.has(props.error)) {
    return (
      <Button variant="outline" size="sm" asChild className="w-fit">
        <Link href="/">
          <LogInIcon aria-hidden />
          {common.backToSignIn}
        </Link>
      </Button>
    );
  }
  return null;
}

export function FormErrorAlert(props: {
  id?: string;
  error: FormErrorCode;
  reverifyHref?: string;
  onReverify?: () => void;
  focusSignal?: number;
}) {
  const { errors } = useMessages();
  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!props.focusSignal) return;
    const form = alertRef.current?.closest("form");
    const firstInvalid = form?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    alertRef.current?.focus();
  }, [props.focusSignal]);

  return (
    <Alert
      id={props.id}
      ref={alertRef}
      tabIndex={-1}
      variant="destructive"
      role="alert"
    >
      <AlertCircleIcon aria-hidden />
      <AlertDescription className="mt-0">
        <span>{errors[props.error]}</span>
        <ErrorRecoveryAction
          error={props.error}
          reverifyHref={props.reverifyHref}
          onReverify={props.onReverify}
        />
      </AlertDescription>
    </Alert>
  );
}

export function TemporaryPasswordNotice(props: {
  password: string;
  targetLabel?: string;
  subtitle?: string;
  primaryCopy?: boolean;
  onDismiss?: () => void;
  autoFocus?: boolean;
}) {
  const { common } = useMessages();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (props.autoFocus) {
      headingRef.current?.focus();
    }
  }, [props.autoFocus, props.password]);

  return (
    <Alert variant="warning">
      <KeyRoundIcon aria-hidden />
      <AlertDescription className="mt-0 w-full gap-2.5">
        <AlertHeading ref={headingRef} tabIndex={-1}>
          {props.targetLabel ?? common.temporaryPassword}
        </AlertHeading>
        <p className="m-0 text-foreground/90">
          {props.subtitle ?? common.temporaryPasswordInstructions}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2 text-foreground">
          <code className="secret text-sm font-semibold">{props.password}</code>
          <CopyButton
            value={props.password}
            contextLabel={props.targetLabel ?? common.temporaryPassword}
            variant={props.primaryCopy ? "default" : "outline"}
          />
        </div>
        {props.onDismiss && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-fit text-foreground hover:bg-warning/10"
            onClick={props.onDismiss}
          >
            <CheckIcon aria-hidden />
            {common.hideSecret}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
