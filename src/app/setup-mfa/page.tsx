import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  hasVerifiedTwoFactor,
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
          <Link
            href={identityPaths.admin}
            className="text-accent-foreground underline underline-offset-4"
          >
            {admin.dashboard}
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
