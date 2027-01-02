import { ArrowRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  destinationWithReason,
  hasVerifiedTwoFactor,
  homePath,
  identityPaths,
  verifyMfaPath,
} from "@/modules/identity/composition";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { enrollAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

export const metadata: Metadata = {
  title: getMessages().mfa.setupTitle,
};

function isRecoveryActive(
  actor: NonNullable<Awaited<ReturnType<typeof access>>>,
) {
  return Boolean(actor.mfaRecoveryUntil && actor.mfaRecoveryUntil > new Date());
}

function resolveExpiryIso(
  recoveryActive: boolean,
  until: Date | null,
): string | null {
  return recoveryActive && until ? until.toISOString() : null;
}

async function enrollmentState(
  actor: NonNullable<Awaited<ReturnType<typeof access>>>,
) {
  const recoveryActive = isRecoveryActive(actor);
  const needsCheck = actor.twoFactorEnabled && recoveryActive;
  const verified =
    actor.twoFactorEnabled &&
    (!needsCheck || (await hasVerifiedTwoFactor(actor.userId)));
  const needsRecoveryCodes =
    verified && (recoveryActive || actor.recoveryCodeCount === 0);
  return {
    configured: verified && !needsRecoveryCodes,
    needsRecoveryCodes,
    recoveryActive,
    recoveryExpiresAtIso: resolveExpiryIso(
      recoveryActive,
      actor.mfaRecoveryUntil,
    ),
  };
}

function SetupFooter(props: { confirmLeave: boolean }) {
  const { mfa } = getMessages();
  const confirm = props.confirmLeave
    ? {
        title: mfa.leaveRecoveryConfirmTitle,
        description: mfa.leaveRecoveryConfirmDescription,
        label: mfa.leaveConfirmAction,
      }
    : undefined;
  return (
    <div className="grid gap-4" data-print-hidden="true">
      <Separator />
      <LogoutButton className="w-full" confirm={confirm} />
    </div>
  );
}

async function Enrollment(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { admin, financialWorkspace, passwordChange } = getMessages();
  const [actor, query] = await Promise.all([access(), props.searchParams]);
  if (!actor) redirect(identityPaths.signIn);
  if (actor.temporaryPasswordUntil) {
    redirect(destinationWithReason(actor, new Date()));
  }
  const state = await enrollmentState(actor);
  const accountLabel =
    actor.accessProfile === "admin"
      ? admin.dashboard
      : financialWorkspace.goToWorkspace;
  const banner =
    query.status === "password-changed" ? (
      <DismissibleSuccessAlert
        message={passwordChange.temporarySavedOnMfa}
        clearParam="status"
      />
    ) : undefined;

  return (
    <div className="my-auto w-full max-w-[32rem]">
      <SetupMfa
        withCard
        configured={state.configured}
        needsRecoveryCodes={state.needsRecoveryCodes}
        reverifyHref={verifyMfaPath(identityPaths.setupMfa)}
        recoveryExpiresAtIso={state.recoveryExpiresAtIso}
        begin={enrollAction}
        finishUrl="/api/mfa/enroll"
        recoveryCodesUrl="/api/mfa/recovery-codes"
        banner={banner}
        accountLink={
          <Button asChild className="w-full">
            <Link href={homePath(actor.accessProfile)}>
              {accountLabel}
              <ArrowRightIcon aria-hidden />
            </Link>
          </Button>
        }
        footer={
          <SetupFooter
            confirmLeave={state.recoveryActive && !state.configured}
          />
        }
      />
    </div>
  );
}

export default function SetupMfaPage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <IdentityBoundary>
      <Enrollment searchParams={props.searchParams} />
    </IdentityBoundary>
  );
}
