"use client";

import { ClockIcon, Loader2Icon, ShieldCheckIcon } from "lucide-react";
import {
  useActionState,
  useEffect,
  useId,
  useState,
  useSyncExternalStore,
} from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/presentation/ui/alert-dialog";
import { Badge } from "@/shared/presentation/ui/badge";
import { Button } from "@/shared/presentation/ui/button";
import type { FormAction, FormState } from "./components";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { OtpField } from "./otp-field";

const CLOCK_TICK_MS = 15_000;
const OTP_LENGTH = 6;
const emptySubscribe = () => () => undefined;

function formatTime(iso: string, timeZone?: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone, timeZoneName: "short" } : {}),
  }).format(new Date(iso));
}

export function LocalTimeText(props: { iso: string }) {
  const label = useSyncExternalStore(
    emptySubscribe,
    () => formatTime(props.iso),
    () => formatTime(props.iso, "UTC"),
  );

  return (
    <time dateTime={props.iso} className="tabular-nums">
      {label}
    </time>
  );
}

export function RecentVerificationStatus(props: {
  expiresAtIso: string | null;
  onVerifyClick?: () => void;
}) {
  const { mfa } = useMessages();
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, CLOCK_TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const expiresMs = props.expiresAtIso
    ? new Date(props.expiresAtIso).getTime()
    : 0;
  const active = Boolean(props.expiresAtIso && expiresMs > now);

  if (active && props.expiresAtIso) {
    return (
      <Badge variant="success" className="w-fit font-normal">
        <ShieldCheckIcon aria-hidden />
        <span>
          {mfa.recentActive("").trimEnd()}{" "}
          <LocalTimeText iso={props.expiresAtIso} />
        </span>
      </Badge>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="warning" className="w-fit font-normal">
        <ClockIcon aria-hidden />
        {mfa.recentExpired}
      </Badge>
      {props.onVerifyClick && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={props.onVerifyClick}
        >
          <ShieldCheckIcon aria-hidden />
          {mfa.verify}
        </Button>
      )}
    </div>
  );
}

export function RecentVerificationDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: FormAction;
  onVerified: (expiresAtIso?: string) => void;
}) {
  const { common, mfa } = useMessages();
  const errorId = useId();
  const [resetSignal, setResetSignal] = useState(0);
  const [state, submit, pending] = useActionState(
    async (prev: FormState, form: FormData): Promise<FormState> => {
      const code = form.get("code");
      const raw = typeof code === "string" ? code : "";
      if (raw.replace(/\D/g, "").length !== OTP_LENGTH) {
        return { error: "mfaCodeMustHaveSixDigits" };
      }
      try {
        const result = await props.action(prev, form);
        if (result.verified) {
          props.onVerified(result.verifiedUntil);
          props.onOpenChange(false);
          return {};
        }
        if (result.error === "invalidMfaCode") {
          setResetSignal((count) => count + 1);
        }
        return result;
      } catch {
        return { error: "connectionFailed" };
      }
    },
    {},
  );

  return (
    <AlertDialog open={props.open} onOpenChange={props.onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-start gap-2">
            <ShieldCheckIcon
              className="mt-0.5 size-5 shrink-0 text-accent-foreground"
              aria-hidden
            />
            <span>{mfa.stepUpTitle}</span>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {mfa.stepUpModalDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={submit} noValidate className="grid gap-4">
          <FormErrorProvider error={state.error} errorId={errorId}>
            <OtpField autoFocus disabled={pending} resetSignal={resetSignal} />
          </FormErrorProvider>
          {state.error && <FormErrorAlert id={errorId} error={state.error} />}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>
              {common.cancel}
            </AlertDialogCancel>
            <Button type="submit" aria-disabled={pending}>
              {pending && (
                <Loader2Icon
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden
                />
              )}
              {pending ? mfa.verifying : mfa.submit}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
