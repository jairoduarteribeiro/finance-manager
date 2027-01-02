import { AlertTriangleIcon, ArrowLeftIcon, LifeBuoyIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  access,
  hasActiveChallenge,
  homePath,
  identityPaths,
} from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  LoginFields,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { recoverAction } from "../actions";

export const metadata: Metadata = {
  title: getMessages().recovery.title,
};

function resolveBackTarget(
  profile: "admin" | "user" | null,
  hasChallenge: boolean,
) {
  const { common } = getMessages();
  if (profile === "admin") {
    return { href: homePath("admin"), label: common.backToPanel };
  }
  if (profile === "user") {
    return { href: homePath("user"), label: common.backToWorkspace };
  }
  if (hasChallenge) {
    return { href: identityPaths.verifyMfa, label: common.back };
  }
  return { href: identityPaths.signIn, label: common.backToSignIn };
}

async function BackAction() {
  const [actor, hasChallenge] = await Promise.all([
    access(),
    hasActiveChallenge(),
  ]);
  const { href, label } = resolveBackTarget(
    actor?.accessProfile ?? null,
    hasChallenge,
  );

  return (
    <Button variant="outline" asChild className="w-full">
      <Link href={href}>
        <ArrowLeftIcon aria-hidden />
        {label}
      </Link>
    </Button>
  );
}

export default function RecoverAccessPage() {
  const { recovery, common } = getMessages();
  return (
    <div className="my-auto grid w-full max-w-[31rem] gap-4">
      <Alert variant="warning">
        <AlertTriangleIcon aria-hidden />
        <AlertDescription className="mt-0 text-pretty">
          {recovery.consequenceWarning}
        </AlertDescription>
      </Alert>
      <Panel
        className="w-full"
        title={recovery.title}
        description={recovery.description}
      >
        <p className="m-0 text-xs font-medium text-pretty text-muted-foreground">
          {recovery.stepBadge} · {recovery.reauthNote}
        </p>
        <IdentityForm action={recoverAction} label={recovery.submit}>
          <LoginFields />
          <Field
            label={recovery.code}
            name="code"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={recovery.codePlaceholder}
            hint={recovery.codeHint}
            inputClassName="font-mono tracking-wide placeholder:font-sans placeholder:tracking-normal"
          />
        </IdentityForm>
        <Separator />
        <p className="m-0 flex items-start gap-2 text-xs text-pretty text-muted-foreground">
          <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{recovery.adminFallback}</span>
        </p>
        <Suspense
          fallback={
            <Button variant="outline" asChild className="w-full">
              <Link href={identityPaths.signIn}>
                <ArrowLeftIcon aria-hidden />
                {common.backToSignIn}
              </Link>
            </Button>
          }
        >
          <BackAction />
        </Suspense>
      </Panel>
    </div>
  );
}
