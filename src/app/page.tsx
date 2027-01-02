import { ArrowRightIcon, InfoIcon, LifeBuoyIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  access,
  destinationWithReason,
  identityPaths,
  signInReason,
} from "@/modules/identity/composition";
import {
  IdentityForm,
  LoginFields,
} from "@/modules/identity/presentation/components";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { loginAction } from "./actions";

export const metadata: Metadata = {
  title: getMessages().signIn.title,
};

async function ActiveSessionBanner() {
  const { signIn } = getMessages();
  const actor = await access();
  if (!actor) return null;
  const target = destinationWithReason(actor, new Date());
  if (target.startsWith("/?reason=")) return null;

  return (
    <Alert>
      <InfoIcon aria-hidden />
      <AlertDescription className="mt-0 flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          {signIn.activeSessionTitle(actor.name)}
        </span>
        <Button size="sm" asChild className="w-fit">
          <Link href={target}>
            {signIn.activeSessionGo}
            <ArrowRightIcon aria-hidden />
          </Link>
        </Button>
      </AlertDescription>
    </Alert>
  );
}

async function ReasonNotice(props: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { signIn } = getMessages();
  const query = await props.searchParams;
  const reason = signInReason(query.reason);
  if (!reason) return null;
  const message =
    reason === "temporary-password-expired"
      ? signIn.temporaryPasswordExpired
      : signIn.sessionExpired;
  return <DismissibleSuccessAlert message={message} clearParam="reason" />;
}

export default function Home(props: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { signIn } = getMessages();
  return (
    <div className="my-auto grid w-full max-w-[29rem] gap-4">
      <Suspense fallback={null}>
        <ReasonNotice searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <ActiveSessionBanner />
      </Suspense>
      <Panel
        title={signIn.title}
        description={signIn.description}
        className="w-full"
      >
        <IdentityForm action={loginAction} label={signIn.title}>
          <LoginFields />
        </IdentityForm>
        <Separator />
        <div className="grid gap-3 text-sm">
          <p className="m-0 flex items-start gap-2 text-muted-foreground">
            <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{signIn.help}</span>
          </p>
          <div className="flex flex-wrap items-baseline gap-x-1.5 text-muted-foreground">
            <span>{signIn.recoverPrompt}</span>
            <Button
              variant="link"
              asChild
              className="h-auto min-h-0 px-0 py-0 text-sm"
            >
              <Link href={identityPaths.recoverAccess}>{signIn.recover}</Link>
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
