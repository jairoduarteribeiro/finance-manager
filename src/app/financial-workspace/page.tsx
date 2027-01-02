import { InfoIcon, LifeBuoyIcon, LockIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  destinationWithReason,
  identityPaths,
  verifyMfaPath,
} from "@/modules/identity/composition";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { WorkspaceRecoverySection } from "@/modules/identity/presentation/workspace-recovery-section";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { verifyInlineAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

export const metadata: Metadata = {
  title: getMessages().financialWorkspace.title,
};

async function FinancialWorkspace(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { financialWorkspace, mfa, passwordChange } = getMessages();
  const [actor, query] = await Promise.all([access(), props.searchParams]);
  if (!actor) redirect(identityPaths.signIn);
  const target = destinationWithReason(actor, new Date());
  if (target !== identityPaths.financialWorkspace) redirect(target);

  const reverifyHref = verifyMfaPath(identityPaths.financialWorkspace);

  return (
    <div className="grid w-full max-w-[44rem] gap-5">
      {query.status === "password-changed" && (
        <DismissibleSuccessAlert
          message={passwordChange.changedSuccess}
          clearParam="status"
        />
      )}
      {query.status === "mfa-verified" && (
        <DismissibleSuccessAlert
          message={mfa.verifiedSuccess}
          clearParam="status"
        />
      )}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div className="grid gap-1">
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {financialWorkspace.title}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            {financialWorkspace.greeting(actor.name)}
          </p>
        </div>
        <nav
          className="flex flex-wrap items-center gap-2"
          aria-label={financialWorkspace.manageAccount}
        >
          <Button variant="secondary" size="sm" asChild>
            <Link href={identityPaths.changePassword}>
              <LockIcon aria-hidden />
              {passwordChange.title}
            </Link>
          </Button>
          <LogoutButton variant="outline" size="sm" />
        </nav>
      </header>
      <Alert>
        <InfoIcon aria-hidden />
        <AlertDescription className="mt-0">
          {financialWorkspace.sharedScopeNotice}
        </AlertDescription>
      </Alert>
      <WorkspaceRecoverySection
        headingId="workspace-recovery-codes-heading"
        remainingCount={actor.recoveryCodeCount}
        reverifyHref={reverifyHref}
        verifyAction={verifyInlineAction}
      />
      <footer className="flex items-start gap-2 text-xs text-muted-foreground">
        <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{financialWorkspace.helpFooter}</span>
      </footer>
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
