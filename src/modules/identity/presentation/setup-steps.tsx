"use client";

import { CheckCircle2Icon, ClockIcon, Loader2Icon } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import { Field, type FormState } from "./components";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert } from "./form-feedback";
import { useMessages } from "./locale";
import { LocalTimeText } from "./recent-verification";

export type SetupView = "prompt" | "pair" | "pending-codes" | "codes" | "done";

const STEP_PASSWORD = 1;
const STEP_PAIR = 2;
const STEP_CODES = 3;

function stepClasses(active: boolean, done: boolean) {
  if (active) {
    return {
      item: "flex items-center gap-1.5 font-semibold text-foreground",
      circle:
        "grid size-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground",
    };
  }
  if (done) {
    return {
      item: "flex items-center gap-1.5 text-success",
      circle:
        "grid size-5 shrink-0 place-items-center rounded-full bg-success text-[11px] font-semibold text-primary-foreground",
    };
  }
  return {
    item: "flex items-center gap-1.5 text-muted-foreground",
    circle:
      "grid size-5 shrink-0 place-items-center rounded-full border border-border text-[11px]",
  };
}

export function StepIndicator(props: { currentStep: number }) {
  const { mfa } = useMessages();
  return (
    <nav aria-label={mfa.setupStepLabel(props.currentStep, STEP_CODES)}>
      <ol className="m-0 flex list-none items-center gap-2 p-0 text-xs">
        {mfa.setupSteps.map((label, index) => {
          const stepNumber = index + 1;
          const active = stepNumber === props.currentStep;
          const classes = stepClasses(active, stepNumber < props.currentStep);
          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={classes.item}
            >
              <span className={classes.circle}>{stepNumber}</span>
              <span className="hidden sm:inline">{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function SetupPrompt(props: {
  setup: FormState;
  begin: (form: FormData) => void;
  starting: boolean;
}) {
  const { common, mfa } = useMessages();
  const errorId = useId();
  return (
    <form action={props.begin} noValidate className="grid gap-4">
      <FormErrorProvider error={props.setup.error} errorId={errorId}>
        <Field
          label={common.currentPassword}
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={common.currentPasswordPlaceholder}
          hint={mfa.setupPasswordHint}
          disabled={props.starting}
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

export function ConfiguredState(props: { accountLink?: ReactNode }) {
  const { mfa } = useMessages();
  return (
    <div className="grid gap-4">
      <Alert variant="success" role="status">
        <CheckCircle2Icon aria-hidden />
        <AlertDescription className="mt-0">
          <span>{mfa.configured}</span>
          <span className="text-foreground/85">{mfa.configuredHelp}</span>
        </AlertDescription>
      </Alert>
      {props.accountLink}
    </div>
  );
}

export function DeadlineAlert(props: { iso: string }) {
  const { mfa } = useMessages();
  return (
    <Alert variant="warning">
      <ClockIcon aria-hidden />
      <AlertDescription className="mt-0">
        <span>
          {mfa.setupRecoveryDeadline("").trimEnd()}{" "}
          <LocalTimeText iso={props.iso} />
        </span>
      </AlertDescription>
    </Alert>
  );
}

export function SetupCard(props: {
  view: SetupView;
  title: string;
  description: string;
  step: number;
  children: ReactNode;
}) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), [props.view]);
  return (
    <Card aria-labelledby={titleId} className="w-full max-w-[32rem]">
      <CardHeader className="gap-3">
        {props.view !== "done" && <StepIndicator currentStep={props.step} />}
        <div className="grid gap-1.5">
          <CardTitle as="h1" id={titleId} ref={headingRef} tabIndex={-1}>
            {props.title}
          </CardTitle>
          <CardDescription>{props.description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>{props.children}</CardContent>
    </Card>
  );
}

export function stepMeta(
  view: SetupView,
  mfa: ReturnType<typeof useMessages>["mfa"],
) {
  if (view === "pair") {
    return {
      step: STEP_PAIR,
      title: mfa.setupStepPairTitle,
      description: mfa.setupStepPairDescription,
    };
  }
  if (view === "pending-codes" || view === "codes") {
    return {
      step: STEP_CODES,
      title: mfa.setupStepCodesTitle,
      description: mfa.setupStepCodesDescription,
    };
  }
  if (view === "done") {
    return {
      step: STEP_CODES,
      title: mfa.setupStepDoneTitle,
      description: mfa.setupStepDoneDescription,
    };
  }
  return {
    step: STEP_PASSWORD,
    title: mfa.setupTitle,
    description: mfa.setupDescription,
  };
}
