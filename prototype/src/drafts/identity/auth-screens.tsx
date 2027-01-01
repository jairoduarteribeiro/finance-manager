import {
  ArrowLeftIcon,
  ArrowRightIcon,
  KeyRoundIcon,
  LifeBuoyIcon,
  ShieldCheckIcon,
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
        <p className="m-0 flex items-center gap-2 text-muted-foreground">
          <LifeBuoyIcon className="size-4 shrink-0" aria-hidden />
          {signIn.help}
        </p>
        <Button variant="outline" asChild className="w-full">
          <a href="#recover">
            <ShieldCheckIcon aria-hidden />
            {signIn.recover}
          </a>
        </Button>
      </div>
    </Panel>
  );
}

export function RecoverAccess() {
  return (
    <Panel title={recovery.title} description={recovery.description}>
      <IdentityForm action={demo} label={recovery.submit}>
        <LoginFields />
        <Field
          label={recovery.code}
          name="code"
          autoComplete="off"
          placeholder={recovery.codePlaceholder}
          icon={
            <KeyRoundIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden
            />
          }
        />
      </IdentityForm>
      <Separator />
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
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <SetupMfa begin={demo} finish={demo} />
    </Panel>
  );
}

export function EnrollQr() {
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <MfaConfirmForm
        setup={{ qr: SAMPLE_QR, setupKey: "JBSWY3DPEHPK3PXP" }}
        done={{}}
        submit={noop}
        pending={false}
      />
    </Panel>
  );
}

export function EnrollCodes() {
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <RecoveryCodesNotice
        codes={SAMPLE_CODES}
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
      <IdentityForm action={demo} label={mfa.submit}>
        <OtpField />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2">
        <Button variant="secondary" asChild className="w-full">
          <a href="#recover">
            <KeyRoundIcon aria-hidden />
            {mfa.useRecoveryCode}
          </a>
        </Button>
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
