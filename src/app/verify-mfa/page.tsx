import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";
import Link from "next/link";

import {
  access,
  homePath,
  identityPaths,
  safeMfaNextPath,
} from "@/modules/identity/composition";
import {
  CodeField,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Separator } from "@/shared/presentation/ui/separator";
import { verifyAction } from "../actions";
import { IdentityBoundary } from "../identity-ui";

async function VerifyMfaScreen(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { mfa, common } = getMessages();
  const [actor, query] = await Promise.all([access(), props.searchParams]);
  const nextPath = safeMfaNextPath(query.next);
  const isAuthenticated = actor !== null;

  return (
    <Panel title={mfa.title} description={mfa.description}>
      <IdentityForm action={verifyAction} label={mfa.submit}>
        {nextPath !== identityPaths.access && (
          <input type="hidden" name="next" value={nextPath} />
        )}
        <CodeField />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2 text-sm">
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-accent-foreground underline underline-offset-4 hover:opacity-80"
          href={identityPaths.recoverAccess}
        >
          <KeyRoundIcon className="size-4 shrink-0" aria-hidden />
          {mfa.useRecoveryCode}
        </Link>
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-muted-foreground underline underline-offset-4 hover:text-foreground"
          href={
            isAuthenticated
              ? homePath(actor.accessProfile)
              : identityPaths.signIn
          }
        >
          <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
          {isAuthenticated ? common.back : common.backToSignIn}
        </Link>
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
