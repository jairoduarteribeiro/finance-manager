"use client";

import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import type { FormAction, FormState } from "./components";
import { postForCodes } from "./fetch-codes";
import { useMessages } from "./locale";
import { MfaConfirmForm } from "./mfa-confirm-form";
import { IssueRecoveryCodes, RecoveryCodesNotice } from "./recovery-codes";
import {
  ConfiguredState,
  DeadlineAlert,
  SetupPrompt,
  StepIndicator,
  stepMeta,
  type SetupView,
} from "./setup-steps";

export { MfaConfirmForm };

const OTP_DIGITS = 6;

function resolveView(input: {
  hasCodes: boolean;
  needsRecoveryCodes?: boolean;
  configured?: boolean;
  hasQr: boolean;
}): SetupView {
  if (input.hasCodes) return "codes";
  if (input.needsRecoveryCodes) return "pending-codes";
  if (input.configured) return "done";
  if (input.hasQr) return "pair";
  return "prompt";
}

function bindSetup(url: string | undefined): FormAction {
  return async (_state, form) => {
    const code = form.get("code");
    if (!url || typeof code !== "string" || code.trim().length === 0) {
      return { error: "mfaCodeRequired" };
    }
    if (code.replace(/\D/g, "").length !== OTP_DIGITS) {
      return { error: "mfaCodeMustHaveSixDigits" };
    }
    return postForCodes({
      url,
      body: code,
      fallback: "mfaConfirmationFailed",
    });
  };
}

function SetupBody(props: {
  view: SetupView;
  setup: FormState;
  done: FormState;
  starting: boolean;
  verifying: boolean;
  resetSignal: number;
  recoveryCodesUrl?: string;
  accountLink?: ReactNode;
  reverifyHref?: string;
  onBegin: (form: FormData) => void;
  onFinish: (form: FormData) => void;
  onBack: () => void;
}) {
  const { mfa } = useMessages();
  if (props.view === "codes" && props.done.codes) {
    return (
      <RecoveryCodesNotice
        codes={props.done.codes}
        accountLink={props.accountLink}
        requireAcknowledge
      />
    );
  }
  if (props.view === "pending-codes" && props.recoveryCodesUrl) {
    return (
      <IssueRecoveryCodes
        url={props.recoveryCodesUrl}
        label={mfa.generateRecoveryCodes}
        description={mfa.recoveryCodesPending}
        accountLink={props.accountLink}
        requireAcknowledge
        reverifyHref={props.reverifyHref}
      />
    );
  }
  if (props.view === "done")
    return <ConfiguredState accountLink={props.accountLink} />;
  if (props.view === "pair") {
    return (
      <MfaConfirmForm
        setup={props.setup}
        done={props.done}
        submit={props.onFinish}
        pending={props.verifying}
        resetSignal={props.resetSignal}
        onBack={props.onBack}
      />
    );
  }
  return (
    <SetupPrompt
      setup={props.setup}
      begin={props.onBegin}
      starting={props.starting}
    />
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
  reverifyHref?: string;
  recoveryExpiresAtIso?: string | null;
  withCard?: boolean;
  banner?: ReactNode;
  footer?: ReactNode;
}) {
  const { mfa } = useMessages();
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [setup, begin, starting] = useActionState(props.begin, {});
  const [stepBack, setStepBack] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const finishAction = props.finish ?? bindSetup(props.finishUrl);
  const [done, finish, verifying] = useActionState(
    async (prev: FormState, form: FormData): Promise<FormState> => {
      const result = await finishAction(prev, form);
      if (result.error === "invalidMfaCode")
        setResetSignal((count) => count + 1);
      return result;
    },
    {},
  );
  const view = resolveView({
    hasCodes: Boolean(done.codes),
    needsRecoveryCodes: props.needsRecoveryCodes,
    configured: props.configured,
    hasQr: Boolean(setup.qr) && !stepBack,
  });
  const meta = stepMeta(view, mfa);
  const deadline =
    view !== "done" && view !== "codes" ? props.recoveryExpiresAtIso : null;
  useEffect(() => headingRef.current?.focus(), [view]);
  const content = (
    <div className="grid gap-4">
      {props.banner}
      {deadline && <DeadlineAlert iso={deadline} />}
      <SetupBody
        view={view}
        setup={setup}
        done={done}
        starting={starting}
        verifying={verifying}
        resetSignal={resetSignal}
        recoveryCodesUrl={props.recoveryCodesUrl}
        accountLink={props.accountLink}
        reverifyHref={props.reverifyHref}
        onBegin={(form) => {
          setStepBack(false);
          begin(form);
        }}
        onFinish={finish}
        onBack={() => {
          setStepBack(true);
        }}
      />
      {props.footer}
    </div>
  );
  if (!props.withCard) return content;
  return (
    <Card aria-labelledby={titleId} className="w-full max-w-[32rem]">
      <CardHeader className="gap-3">
        {view !== "done" && <StepIndicator currentStep={meta.step} />}
        <div className="grid gap-1.5">
          <CardTitle as="h1" id={titleId} ref={headingRef} tabIndex={-1}>
            {meta.title}
          </CardTitle>
          <CardDescription>{meta.description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}
