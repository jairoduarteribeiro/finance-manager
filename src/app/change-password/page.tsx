import { redirect } from "next/navigation";
import {
  access,
  identityPaths,
  passwordChangeRedirect,
} from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { changeAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

function ChangePassword(props: { temporary: boolean }) {
  const { passwordChange, common } = getMessages();
  return (
    <Panel
      title={passwordChange.title}
      description={props.temporary ? passwordChange.temporaryPrompt : undefined}
    >
      <IdentityForm
        action={changeAction}
        label={passwordChange.submit}
        reverifyHref={props.temporary ? undefined : identityPaths.verifyMfa}
      >
        <Field
          label={
            props.temporary ? common.temporaryPassword : common.currentPassword
          }
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label={passwordChange.replacement}
          name="replacement"
          type="password"
          autoComplete="new-password"
          hint={passwordChange.replacementHint}
        />
        <Field
          label={passwordChange.confirmation}
          name="confirmation"
          type="password"
          autoComplete="new-password"
        />
      </IdentityForm>
      <LogoutButton />
    </Panel>
  );
}

async function PasswordScreen() {
  const actor = await access();
  if (!actor) redirect(identityPaths.signIn);
  const target = passwordChangeRedirect(actor, new Date());
  if (target) redirect(target);
  return <ChangePassword temporary={!!actor.temporaryPasswordUntil} />;
}

export default function ChangePasswordPage() {
  return (
    <IdentityBoundary>
      <PasswordScreen />
    </IdentityBoundary>
  );
}
