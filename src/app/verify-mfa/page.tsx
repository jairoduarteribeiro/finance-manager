import { ArrowLeftIcon, KeyRoundIcon, LogInIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  destinationWithReason,
  hasActiveChallenge,
  homePath,
  identityPaths,
  safeMfaNextPath,
} from "@/modules/identity/composition";
import { IdentityForm } from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { OtpField } from "@/modules/identity/presentation/otp-field";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { verifyAction } from "../actions";
import { IdentityBoundary } from "../identity-ui";

export const metadata: Metadata = {
  title: getMessages().mfa.title,
};

function targetLabel(nextPath: string, profile: "admin" | "user") {
  const { admin, financialWorkspace, passwordChange, mfa } = getMessages();
  if (nextPath === identityPaths.changePassword) return passwordChange.title;
  if (nextPath === identityPaths.admin) return admin.title;
  if (nextPath === identityPaths.financialWorkspace)
    return financialWorkspace.title;
  if (nextPath === identityPaths.setupMfa) return mfa.setupTitle;
  return profile === "admin" ? admin.title : financialWorkspace.title;
}

function resolveCopy(profile: "admin" | "user" | null, nextPath: string) {
  const { mfa, common } = getMessages();
  if (!profile) {
    return {
      title: mfa.title,
      description: mfa.description,
      backHref: identityPaths.signIn,
      backLabel: common.backToSignIn,
    };
  }
  return {
    title: mfa.stepUpTitle,
    description: mfa.stepUpDescription(targetLabel(nextPath, profile)),
    backHref: homePath(profile),
    backLabel:
      profile === "admin" ? common.backToPanel : common.backToWorkspace,
  };
}

function ExpiredChallengePanel() {
  const { mfa, common } = getMessages();
  return (
    <Panel
      className="my-auto w-full max-w-[29rem]"
      title={mfa.expiredChallengeTitle}
      description={mfa.expiredChallengeDescription}
    >
      <Button asChild className="w-full">
        <Link href={identityPaths.signIn}>
          <LogInIcon aria-hidden />
          {common.backToSignIn}
        </Link>
      </Button>
    </Panel>
  );
}

function RecoveryHint() {
  const { mfa } = getMessages();
  return (
    <div className="grid gap-1 text-center text-xs text-muted-foreground">
      <Button variant="ghost" size="sm" asChild className="w-full">
        <Link href={identityPaths.recoverAccess}>
          <KeyRoundIcon aria-hidden />
          {mfa.useRecoveryCode}
        </Link>
      </Button>
      <span>{mfa.useRecoveryCodeWarning}</span>
    </div>
  );
}

function requiresEnrollmentRedirect(
  actor: NonNullable<Awaited<ReturnType<typeof access>>>,
) {
  return !actor.twoFactorEnabled || Boolean(actor.mfaRecoveryUntil);
}

function NextPathInput(props: { nextPath: string }) {
  if (props.nextPath === identityPaths.access) return null;
  return <input type="hidden" name="next" value={props.nextPath} />;
}

async function VerifyMfaScreen(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { mfa } = getMessages();
  const [actor, activeChallenge, query] = await Promise.all([
    access(),
    hasActiveChallenge(),
    props.searchParams,
  ]);
  if (actor && requiresEnrollmentRedirect(actor)) {
    redirect(destinationWithReason(actor, new Date()));
  }
  if (!actor && !activeChallenge) return <ExpiredChallengePanel />;

  const nextPath = safeMfaNextPath(query.next);
  const copy = resolveCopy(actor?.accessProfile ?? null, nextPath);

  return (
    <Panel
      className="my-auto w-full max-w-[29rem]"
      title={copy.title}
      description={copy.description}
    >
      <IdentityForm
        action={verifyAction}
        label={mfa.submit}
        pendingLabel={mfa.verifying}
      >
        <NextPathInput nextPath={nextPath} />
        <OtpField autoFocus />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2">
        {!actor && <RecoveryHint />}
        <Button variant="outline" asChild className="w-full">
          <Link href={copy.backHref}>
            <ArrowLeftIcon aria-hidden />
            {copy.backLabel}
          </Link>
        </Button>
      </div>
    </Panel>
  );
}

export default function VerifyMfaPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <IdentityBoundary>
      <VerifyMfaScreen searchParams={props.searchParams} />
    </IdentityBoundary>
  );
}
