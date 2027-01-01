import { KeyRoundIcon, ShieldCheckIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  destination,
  identityPaths,
  verifyMfaPath,
} from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { RecoveryCodesCard } from "@/modules/identity/presentation/recovery-codes";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

async function FinancialWorkspace(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { financialWorkspace, mfa, passwordChange } = getMessages();
  const [actor, query] = await Promise.all([access(), props.searchParams]);
  if (
    !actor ||
    destination(actor, new Date()) !== identityPaths.financialWorkspace
  )
    redirect(identityPaths.access);
  const reverifyHref = verifyMfaPath(identityPaths.financialWorkspace);
  return (
    <div className="grid w-full max-w-[36rem] gap-4">
      {query.status === "password-changed" && (
        <DismissibleSuccessAlert message={passwordChange.changedSuccess} />
      )}
      <Panel
        className="w-full"
        title={financialWorkspace.title}
        description={financialWorkspace.greeting(actor.name)}
      >
        <Alert>
          <SparklesIcon aria-hidden />
          <AlertDescription className="mt-0">
            {financialWorkspace.placeholderNotice}
          </AlertDescription>
        </Alert>
        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label={financialWorkspace.manageAccount}
          >
            <Button variant="secondary" size="sm" asChild>
              <Link href={reverifyHref}>
                <ShieldCheckIcon aria-hidden />
                {mfa.verify}
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href={identityPaths.changePassword}>
                <KeyRoundIcon aria-hidden />
                {passwordChange.title}
              </Link>
            </Button>
          </nav>
          <LogoutButton />
        </div>
      </Panel>
      <RecoveryCodesCard
        headingId="workspace-recovery-codes-heading"
        reverifyHref={reverifyHref}
      />
    </div>
  );
}

export default function FinancialWorkspacePage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <IdentityBoundary>
      <FinancialWorkspace searchParams={props.searchParams} />
    </IdentityBoundary>
  );
}
