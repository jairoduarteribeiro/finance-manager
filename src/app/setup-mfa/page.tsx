import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  hasVerifiedTwoFactor,
  homePath,
  identityPaths,
} from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { enrollAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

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
  const { mfa, admin, financialWorkspace } = getMessages();
  const actor = await access();
  if (!actor || actor.temporaryPasswordUntil) redirect(identityPaths.access);
  const state = await enrollmentState(actor);
  const accountLabel =
    actor.accessProfile === "admin"
      ? admin.dashboard
      : financialWorkspace.goToWorkspace;
  return (
    <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
      <SetupMfa
        configured={state.configured}
        needsRecoveryCodes={state.needsRecoveryCodes}
        begin={enrollAction}
        finishUrl="/api/mfa/enroll"
        recoveryCodesUrl="/api/mfa/recovery-codes"
        accountLink={
          <Button asChild className="w-full">
            <Link href={homePath(actor.accessProfile)}>
              {accountLabel}
              <ArrowRightIcon aria-hidden />
            </Link>
          </Button>
        }
      />
      <Separator />
      <LogoutButton />
    </Panel>
  );
}

export default function SetupMfaPage() {
  return (
    <IdentityBoundary>
      <Enrollment />
    </IdentityBoundary>
  );
}
