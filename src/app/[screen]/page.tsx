import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  access,
  hasVerifiedTwoFactor,
  identityPaths,
  goToAccount,
  passwordChangeRedirect,
} from "@/modules/identity/composition";
import {
  CodeField,
  Field,
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import {
  changeAction,
  enrollAction,
  logoutAction,
  recoverAction,
  verifyAction,
} from "../actions";
import { getMessages } from "@/modules/identity/presentation/messages";
import { AdminScreen } from "./admin";

function Logout() {
  const { common } = getMessages();
  return (
    <form action={logoutAction}>
      <button className="button secondary">{common.signOut}</button>
    </form>
  );
}

function Verify() {
  const { mfa } = getMessages();
  return (
    <Panel title={mfa.title} description={mfa.description}>
      <IdentityForm action={verifyAction} label={mfa.submit}>
        <CodeField />
      </IdentityForm>
      <Link className="text-link" href={identityPaths.recoverAccess}>
        {mfa.useRecoveryCode}
      </Link>
    </Panel>
  );
}

function Recover() {
  const { recovery, common } = getMessages();
  return (
    <Panel title={recovery.title} description={recovery.description}>
      <IdentityForm action={recoverAction} label={recovery.submit}>
        <LoginFields />
        <Field label={recovery.code} name="code" autoComplete="off" />
      </IdentityForm>
      <Link className="text-link" href={identityPaths.signIn}>
        {common.backToSignIn}
      </Link>
    </Panel>
  );
}

function ChangePassword(props: { temporary: boolean }) {
  const { passwordChange, common } = getMessages();
  return (
    <Panel
      title={passwordChange.title}
      description={props.temporary ? passwordChange.temporaryPrompt : undefined}
    >
      <IdentityForm
        action={changeAction}
        label={passwordChange.submit}
        reverifyHref={props.temporary ? undefined : identityPaths.verifyMfa}
      >
        <Field
          label={
            props.temporary ? common.temporaryPassword : common.currentPassword
          }
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label={passwordChange.replacement}
          name="replacement"
          type="password"
          autoComplete="new-password"
          hint={passwordChange.replacementHint}
        />
        <Field
          label={passwordChange.confirmation}
          name="confirmation"
          type="password"
          autoComplete="new-password"
        />
      </IdentityForm>
      <Logout />
    </Panel>
  );
}

type ScreenProps = { params: Promise<{ screen: string }> };

async function Screen({ params }: ScreenProps) {
  const { screen } = await params;
  const path = `/${screen}`;
  if (path === identityPaths.access) return goToAccount();
  if (path === identityPaths.verifyMfa) return <Verify />;
  if (path === identityPaths.recoverAccess) return <Recover />;
  if (path === identityPaths.admin) return <AdminScreen />;
  if (path === identityPaths.financialWorkspace) return <FinancialWorkspace />;
  if (path === identityPaths.setupMfa) return <Enrollment />;
  if (path === identityPaths.changePassword) return <PasswordScreen />;
  notFound();
}

async function enrollmentState(
  actor: NonNullable<Awaited<ReturnType<typeof access>>>,
) {
  const recoveryActive = Boolean(
    actor.mfaRecoveryUntil && actor.mfaRecoveryUntil > new Date(),
  );
  const verified =
    actor.twoFactorEnabled &&
    (!recoveryActive || (await hasVerifiedTwoFactor(actor.userId)));
  const needsRecoveryCodes =
    verified && (recoveryActive || actor.recoveryCodeCount === 0);
  return { configured: verified && !needsRecoveryCodes, needsRecoveryCodes };
}

async function Enrollment() {
  const { mfa, admin } = getMessages();
  const actor = await access();
  if (!actor || actor.accessProfile !== "admin" || actor.temporaryPasswordUntil)
    redirect(identityPaths.access);
  const state = await enrollmentState(actor);
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <SetupMfa
        configured={state.configured}
        needsRecoveryCodes={state.needsRecoveryCodes}
        begin={enrollAction}
        finishUrl="/api/mfa/enroll"
        recoveryCodesUrl="/api/mfa/recovery-codes"
        accountLink={
          <Link href={identityPaths.admin} className="text-link">
            {admin.dashboard}
          </Link>
        }
      />
      <Logout />
    </Panel>
  );
}

async function PasswordScreen() {
  const actor = await access();
  if (!actor) redirect(identityPaths.signIn);
  const target = passwordChangeRedirect(actor, new Date());
  if (target) redirect(target);
  return <ChangePassword temporary={!!actor.temporaryPasswordUntil} />;
}

async function FinancialWorkspace() {
  const { financialWorkspace, passwordChange } = getMessages();
  const actor = await access();
  if (!actor || actor.accessProfile !== "user" || actor.temporaryPasswordUntil)
    redirect(identityPaths.access);
  return (
    <Panel
      title={financialWorkspace.title}
      description={financialWorkspace.greeting(actor.name)}
    >
      <Link className="text-link" href={identityPaths.changePassword}>
        {passwordChange.title}
      </Link>
      <Logout />
    </Panel>
  );
}

export default function ScreenPage(props: ScreenProps) {
  const { shell } = getMessages();
  return (
    <Suspense fallback={<p role="status">{shell.loading}</p>}>
      <Screen {...props} />
    </Suspense>
  );
}
