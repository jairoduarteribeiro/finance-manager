import Link from "next/link";
import { redirect } from "next/navigation";
import { access, identityPaths } from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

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
      <LogoutButton />
    </Panel>
  );
}

export default function FinancialWorkspacePage() {
  return (
    <IdentityBoundary>
      <FinancialWorkspace />
    </IdentityBoundary>
  );
}
