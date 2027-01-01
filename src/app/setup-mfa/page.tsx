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
          <Link
            href={homePath(actor.accessProfile)}
            className="text-accent-foreground underline underline-offset-4"
          >
            {accountLabel}
          </Link>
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
