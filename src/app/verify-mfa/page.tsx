import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";
import Link from "next/link";

import {
  access,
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
        <OtpField />
      </IdentityForm>
      <Separator />
      <div className="grid gap-2">
        <Button variant="secondary" asChild className="w-full">
          <Link href={identityPaths.recoverAccess}>
            <KeyRoundIcon aria-hidden />
            {mfa.useRecoveryCode}
          </Link>
        </Button>
        <Button variant="outline" asChild className="w-full">
          <Link
            href={
              isAuthenticated
                ? homePath(actor.accessProfile)
                : identityPaths.signIn
            }
          >
            <ArrowLeftIcon aria-hidden />
            {isAuthenticated ? common.back : common.backToSignIn}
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
