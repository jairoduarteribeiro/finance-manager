import { ArrowLeftIcon, LockIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  identityPaths,
  passwordChangeRedirect,
  verifyMfaPath,
} from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { PasswordChangeFields } from "@/modules/identity/presentation/interactive-fields";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { changeAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

function ChangePassword(props: { temporary: boolean; backHref: string }) {
  const { passwordChange, common } = getMessages();
  return (
    <Panel
      title={
        props.temporary ? passwordChange.temporaryTitle : passwordChange.title
      }
      description={
        props.temporary
          ? passwordChange.temporaryPrompt
          : passwordChange.description
      }
    >
      <IdentityForm
        action={changeAction}
        label={passwordChange.submit}
        reverifyHref={
          props.temporary
            ? undefined
            : verifyMfaPath(identityPaths.changePassword)
        }
      >
        {!props.temporary && (
          <Field
            label={common.currentPassword}
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder={common.currentPasswordPlaceholder}
            icon={
              <LockIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden
              />
            }
          />
        )}
        <PasswordChangeFields />
      </IdentityForm>
      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!props.temporary && (
          <Button variant="ghost" asChild>
            <Link href={props.backHref}>
              <ArrowLeftIcon aria-hidden />
              {common.back}
            </Link>
          </Button>
        )}
        <LogoutButton />
      </div>
    </Panel>
  );
}

async function PasswordScreen() {
  const actor = await access();
  if (!actor) redirect(identityPaths.signIn);
  const target = passwordChangeRedirect(actor, new Date());
  if (target) redirect(target);
  const backHref =
    actor.accessProfile === "admin"
      ? identityPaths.admin
      : identityPaths.financialWorkspace;
  return (
    <ChangePassword
      temporary={actor.temporaryPasswordUntil !== null}
      backHref={backHref}
    />
  );
}

export default function ChangePasswordPage() {
  return (
    <IdentityBoundary>
      <PasswordScreen />
    </IdentityBoundary>
  );
}
