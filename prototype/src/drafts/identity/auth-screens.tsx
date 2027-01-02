import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  KeyRoundIcon,
  LifeBuoyIcon,
} from "lucide-react";

import {
  Field,
  IdentityForm,
  LoginFields,
  type FormState,
} from "../../../../src/modules/identity/presentation/components";
import { PasswordChangeFields } from "../../../../src/modules/identity/presentation/interactive-fields";
import { getMessages } from "../../../../src/modules/identity/presentation/messages";
import { OtpField } from "../../../../src/modules/identity/presentation/otp-field";
import { Panel } from "../../../../src/modules/identity/presentation/panel";
import { RecoveryCodesNotice } from "../../../../src/modules/identity/presentation/recovery-codes";
import {
  MfaConfirmForm,
  SetupMfa,
} from "../../../../src/modules/identity/presentation/setup-mfa";
import {
  Alert,
  AlertDescription,
} from "../../../../src/shared/presentation/ui/alert";
import { Button } from "../../../../src/shared/presentation/ui/button";
import { Separator } from "../../../../src/shared/presentation/ui/separator";

const { common, financialWorkspace, mfa, passwordChange, recovery, signIn } =
  getMessages();

const SAMPLE_CODES = [
  "sample-code-one-0000000000000001",
  "sample-code-two-0000000000000002",
  "sample-code-three-00000000000003",
  "sample-code-four-000000000000004",
  "sample-code-five-000000000000005",
  "sample-code-six-0000000000000006",
  "sample-code-seven-00000000000007",
  "sample-code-eight-00000000000008",
];
const SAMPLE_QR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='192' height='192' viewBox='0 0 24 24' fill='none' stroke='%23111827' stroke-width='1.5'%3E%3Crect x='3' y='3' width='7' height='7'/%3E%3Crect x='14' y='3' width='7' height='7'/%3E%3Crect x='3' y='14' width='7' height='7'/%3E%3Cpath d='M14 14h3v3h-3zM18 14h3v3h-3zM14 18h3v3h-3zM18 18h3v3h-3z'/%3E%3C/svg%3E";

const demo = (): Promise<FormState> =>
  Promise.resolve({ error: "operationFailed" });
const noop = () => undefined;

export function SignIn() {
  return (
    <Panel title={signIn.title} description={signIn.description}>
      <IdentityForm action={demo} label={signIn.title}>
        <LoginFields />
      </IdentityForm>
      <Separator />
      <div className="grid gap-3 text-sm">
        <p className="m-0 flex items-start gap-2 text-muted-foreground">
          <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{signIn.help}</span>
        </p>
        <div className="flex flex-wrap items-baseline gap-x-1.5 text-muted-foreground">
          <span>{signIn.recoverPrompt}</span>
          <Button variant="link" asChild className="h-auto min-h-0 p-0 text-sm">
            <a href="#recover">{signIn.recover}</a>
          </Button>
        </div>
      </div>
    </Panel>
  );
}

export function RecoverAccess() {
  return (
    <Panel
      className="w-full max-w-[31rem]"
      title={recovery.title}
      description={recovery.description}
    >
      <p className="m-0 text-xs font-medium text-muted-foreground">
        {recovery.stepBadge}
      </p>
      <Alert variant="warning">
        <AlertTriangleIcon aria-hidden />
        <AlertDescription className="mt-0">
          {recovery.consequenceWarning}
        </AlertDescription>
      </Alert>
      <IdentityForm action={demo} label={recovery.submit}>
        <LoginFields />
        <Field
          label={recovery.code}
          name="code"
          autoComplete="off"
          placeholder={recovery.codePlaceholder}
          hint={recovery.codeHint}
          inputClassName="font-mono tracking-wide"
        />
      </IdentityForm>
      <Separator />
      <p className="m-0 flex items-start gap-2 text-xs text-muted-foreground">
        <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{recovery.adminFallback}</span>
      </p>
      <Button variant="outline" asChild className="w-full">
        <a href="#default">
          <ArrowLeftIcon aria-hidden />
          {common.backToSignIn}
        </a>
      </Button>
    </Panel>
  );
}

export function Password() {
  return (
    <Panel
      title={passwordChange.temporaryTitle}
      description={passwordChange.temporaryPrompt}
    >
      <IdentityForm action={demo} label={passwordChange.submit}>
        <PasswordChangeFields />
      </IdentityForm>
    </Panel>
  );
}

export function Enroll() {
  return <SetupMfa withCard begin={demo} finish={demo} />;
}

export function EnrollQr() {
  return (
    <Panel
      className="w-full max-w-[32rem]"
      title={mfa.setupStepPairTitle}
      description={mfa.setupStepPairDescription}
    >
      <MfaConfirmForm
        setup={{
          qr: SAMPLE_QR,
          setupKey: "JBSWY3DPEHPK3PXP",
          totpUri:
            "otpauth://totp/Finance%20Manager:alex?secret=JBSWY3DPEHPK3PXP",
        }}
        done={{}}
        submit={noop}
        pending={false}
      />
    </Panel>
  );
}

export function EnrollCodes() {
  return (
    <Panel
      className="w-full max-w-[32rem]"
      title={mfa.setupStepCodesTitle}
      description={mfa.setupStepCodesDescription}
    >
      <RecoveryCodesNotice
        codes={SAMPLE_CODES}
        requireAcknowledge
        accountLink={
          <Button asChild className="w-full">
            <a href="#workspace">
              {financialWorkspace.goToWorkspace}
              <ArrowRightIcon aria-hidden />
            </a>
          </Button>
        }
      />
    </Panel>
  );
}

export function VerifyMfa() {
  return (
    <Panel title={mfa.title} description={mfa.description}>
      <IdentityForm
        action={demo}
        label={mfa.submit}
        pendingLabel={mfa.verifying}
      >
        <OtpField autoFocus />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2">
        <div className="grid gap-1 text-center text-xs text-muted-foreground">
          <Button variant="ghost" size="sm" asChild className="w-full">
            <a href="#recover">
              <KeyRoundIcon aria-hidden />
              {mfa.useRecoveryCode}
            </a>
          </Button>
          <span>{mfa.useRecoveryCodeWarning}</span>
        </div>
        <Button variant="outline" asChild className="w-full">
          <a href="#default">
            <ArrowLeftIcon aria-hidden />
            {common.backToSignIn}
          </a>
        </Button>
      </div>
    </Panel>
  );
}
