import { KeyRoundIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { access, identityPaths } from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

async function FinancialWorkspace(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { financialWorkspace, passwordChange } = getMessages();
  const [actor, query] = await Promise.all([access(), props.searchParams]);
  if (!actor || actor.accessProfile !== "user" || actor.temporaryPasswordUntil)
    redirect(identityPaths.access);
  return (
    <div className="grid w-full max-w-[29rem] gap-4">
      {query.status === "password-changed" && (
        <DismissibleSuccessAlert message={passwordChange.changedSuccess} />
      )}
      <Panel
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
          <Button variant="secondary" asChild>
            <Link href={identityPaths.changePassword}>
              <KeyRoundIcon aria-hidden />
              {passwordChange.title}
            </Link>
          </Button>
          <LogoutButton />
        </div>
      </Panel>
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
