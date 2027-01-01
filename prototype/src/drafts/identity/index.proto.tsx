import { definePrototype, type PrototypeProps } from "@protohq/cli";
import {
  ArrowLeftIcon,
  KeyRoundIcon,
  LifeBuoyIcon,
  ShieldCheckIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import {
  CodeField,
  Field,
  IdentityForm,
  LoginFields,
  Panel,
  type FormState,
} from "../../../../src/modules/identity/presentation/components";
import { PasswordChangeFields } from "../../../../src/modules/identity/presentation/interactive-fields";
import { getMessages } from "../../../../src/modules/identity/presentation/messages";
import { RecoveryCodesNotice } from "../../../../src/modules/identity/presentation/recovery-codes";
import {
  MfaConfirmForm,
  SetupMfa,
} from "../../../../src/modules/identity/presentation/setup-mfa";
import { Separator } from "../../../../src/shared/presentation/ui/separator";
import { AdminPanel, WorkspacePanel } from "./screens";

const { common, financialWorkspace, mfa, passwordChange, recovery, signIn } =
  getMessages();

export const meta = definePrototype({
  title: "Sign-in and administration",
  states: [
    { id: "default", label: "Sign in" },
    { id: "recover", label: "Recover access" },
    { id: "password", label: "Password change" },
    { id: "enroll", label: "Set up MFA" },
    { id: "enroll-qr", label: "Set up MFA (QR code)" },
    { id: "enroll-codes", label: "Set up MFA (recovery codes)" },
    { id: "verify", label: "Verify MFA" },
    { id: "admin", label: "Admin panel" },
    { id: "workspace", label: "Financial workspace" },
  ],
});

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

function SignIn() {
  return (
    <Panel title={signIn.title} description={signIn.description}>
      <IdentityForm action={demo} label={signIn.title}>
        <LoginFields />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2 text-sm">
        <p className="m-0 flex items-center gap-2 text-muted-foreground">
          <LifeBuoyIcon className="size-4 shrink-0" aria-hidden />
          {signIn.help}
        </p>
        <a
          className="inline-flex w-fit items-center gap-1.5 text-accent-foreground underline underline-offset-4 hover:opacity-80"
          href="#recover"
        >
          <ShieldCheckIcon className="size-4 shrink-0" aria-hidden />
          {signIn.recover}
        </a>
      </div>
    </Panel>
  );
}

function RecoverAccess() {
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
      <a
        className="inline-flex w-fit items-center gap-1.5 text-sm text-accent-foreground underline underline-offset-4 hover:opacity-80"
        href="#default"
      >
        <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
        {common.backToSignIn}
      </a>
    </Panel>
  );
}

function Password() {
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

function Enroll() {
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <SetupMfa begin={demo} finish={demo} />
    </Panel>
  );
}

function EnrollQr() {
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

function EnrollCodes() {
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <RecoveryCodesNotice
        codes={SAMPLE_CODES}
        accountLink={
          <a
            href="#workspace"
            className="text-accent-foreground underline underline-offset-4"
          >
            {financialWorkspace.goToWorkspace}
          </a>
        }
      />
    </Panel>
  );
}

function VerifyMfa() {
  return (
    <Panel title={mfa.title} description={mfa.description}>
      <IdentityForm action={demo} label={mfa.submit}>
        <CodeField />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2 text-sm">
        <a
          className="inline-flex w-fit items-center gap-1.5 text-accent-foreground underline underline-offset-4 hover:opacity-80"
          href="#recover"
        >
          <KeyRoundIcon className="size-4 shrink-0" aria-hidden />
          {mfa.useRecoveryCode}
        </a>
        <a
          className="inline-flex w-fit items-center gap-1.5 text-muted-foreground underline underline-offset-4 hover:text-foreground"
          href="#default"
        >
          <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
          {common.backToSignIn}
        </a>
      </div>
    </Panel>
  );
}

const VIEWS = new Map<string, () => ReactNode>([
  ["default", () => <SignIn />],
  ["recover", () => <RecoverAccess />],
  ["password", () => <Password />],
  ["enroll", () => <Enroll />],
  ["enroll-qr", () => <EnrollQr />],
  ["enroll-codes", () => <EnrollCodes />],
  ["verify", () => <VerifyMfa />],
  ["admin", () => <AdminPanel />],
  ["workspace", () => <WorkspacePanel />],
]);

export default function Identity({ state }: PrototypeProps) {
  return VIEWS.get(state)?.() ?? <SignIn />;
}
