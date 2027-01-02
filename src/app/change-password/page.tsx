import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  access,
  homePath,
  identityPaths,
  passwordChangeRedirect,
  verifyMfaPath,
} from "@/modules/identity/composition";
import { ChangePasswordForm } from "@/modules/identity/presentation/change-password-form";
import { PasswordChangeFields } from "@/modules/identity/presentation/interactive-fields";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { changeAction, verifyInlineAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

export const metadata: Metadata = {
  title: getMessages().passwordChange.title,
};

function PasswordFooter(props: { temporary: boolean; backHref: string }) {
  const { common } = getMessages();
  if (props.temporary) return <LogoutButton className="w-full" />;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="outline" asChild>
        <Link href={props.backHref}>
          <ArrowLeftIcon aria-hidden />
          {common.back}
        </Link>
      </Button>
      <LogoutButton variant="ghost" />
    </div>
  );
}

function passwordNotice(temporary: boolean, needsMfaStep: boolean) {
  const { passwordChange } = getMessages();
  if (!temporary) return passwordChange.otherSessionsNotice;
  return needsMfaStep ? passwordChange.temporaryStepHint : null;
}

function ChangePassword(props: {
  temporary: boolean;
  needsMfaStep: boolean;
  name: string;
  username?: string;
  backHref: string;
}) {
  const { passwordChange, common } = getMessages();
  const title = props.temporary
    ? passwordChange.temporaryTitle
    : passwordChange.title;
  const description = props.temporary
    ? passwordChange.temporaryPrompt
    : passwordChange.description;
  const notice = passwordNotice(props.temporary, props.needsMfaStep);

  return (
    <Panel
      className="my-auto w-full max-w-[29rem]"
      title={title}
      description={description}
    >
      <p className="m-0 text-xs font-medium text-muted-foreground">
        {common.accountContext(props.name, props.username)}
      </p>
      {notice && <p className="m-0 text-xs text-muted-foreground">{notice}</p>}
      <ChangePasswordForm
        action={changeAction}
        label={passwordChange.submit}
        reverifyHref={
          props.temporary
            ? undefined
            : verifyMfaPath(identityPaths.changePassword)
        }
        verifyAction={props.temporary ? undefined : verifyInlineAction}
      >
        {props.username && (
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={props.username}
            readOnly
            hidden
          />
        )}
        <PasswordChangeFields includeCurrentPassword={!props.temporary} />
      </ChangePasswordForm>
      <Separator />
      <PasswordFooter temporary={props.temporary} backHref={props.backHref} />
    </Panel>
  );
}

async function PasswordScreen() {
  const actor = await access();
  if (!actor) redirect(identityPaths.signIn);
  const target = passwordChangeRedirect(actor, new Date());
  if (target) redirect(target);
  return (
    <ChangePassword
      temporary={actor.temporaryPasswordUntil !== null}
      needsMfaStep={!actor.twoFactorEnabled}
      name={actor.name}
      username={actor.username}
      backHref={homePath(actor.accessProfile)}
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
