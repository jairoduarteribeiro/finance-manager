"use client";

import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  Loader2Icon,
  QrCodeIcon,
} from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import type { FormState } from "./components";
import { CopyButton } from "./copy-button";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { OtpField } from "./otp-field";

const KEY_GROUP_SIZE = 4;

function formatSetupKey(raw: string) {
  const clean = raw.replace(/\s+/g, "");
  return (
    clean.match(new RegExp(`.{1,${String(KEY_GROUP_SIZE)}}`, "g"))?.join(" ") ??
    clean
  );
}

function QrBlock(props: { qr?: string; totpUri?: string }) {
  const { mfa } = useMessages();
  const [showMobileQr, setShowMobileQr] = useState(false);

  return (
    <>
      {props.totpUri && (
        <Button variant="outline" asChild className="w-full sm:hidden">
          <a href={props.totpUri}>
            <ExternalLinkIcon aria-hidden />
            {mfa.openAuthenticatorApp}
          </a>
        </Button>
      )}
      <div className={showMobileQr ? "grid gap-2" : "hidden sm:block"}>
        <div className="flex justify-center rounded-lg border border-border bg-qr-surface p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- Local in-memory QR code containing the enrollment secret. */}
          <img
            className="qr"
            src={props.qr}
            alt={mfa.qrAlt}
            width={192}
            height={192}
          />
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit sm:hidden"
        onClick={() => {
          setShowMobileQr((current) => !current);
        }}
      >
        <QrCodeIcon aria-hidden />
        {mfa.qrMobileToggle}
      </Button>
    </>
  );
}

export function MfaConfirmForm(props: {
  setup: FormState;
  done: FormState;
  submit: (form: FormData) => void;
  pending: boolean;
  resetSignal?: number;
  onBack?: () => void;
}) {
  const { common, mfa } = useMessages();
  const errorId = useId();

  return (
    <form action={props.submit} noValidate className="grid gap-4">
      <p className="m-0 text-sm text-muted-foreground">{mfa.qrInstructions}</p>
      <QrBlock qr={props.setup.qr} totpUri={props.setup.totpUri} />
      {props.setup.setupKey && (
        <div className="grid gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">
            {mfa.setupKeyLabel}
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-secondary/40 px-3 py-2">
            <code className="secret text-sm font-semibold tracking-wide">
              {formatSetupKey(props.setup.setupKey)}
            </code>
            <CopyButton
              value={props.setup.setupKey}
              contextLabel={mfa.setupKeyLabel}
            />
          </div>
        </div>
      )}
      <FormErrorProvider error={props.done.error} errorId={errorId}>
        <OtpField disabled={props.pending} resetSignal={props.resetSignal} />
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
      {props.onBack && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-fit"
          disabled={props.pending}
          onClick={props.onBack}
        >
          <ArrowLeftIcon aria-hidden />
          {common.back}
        </Button>
      )}
    </form>
  );
}
