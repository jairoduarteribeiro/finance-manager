import { definePrototype, type PrototypeProps } from "@protohq/cli";

import {
  CodeField,
  IdentityForm,
  LoginFields,
  Panel,
  type FormState,
} from "../../../../src/modules/identity/presentation/components";
import { CreateAccountForm } from "../../../../src/modules/identity/presentation/create-account-form";
import { PasswordChangeFields } from "../../../../src/modules/identity/presentation/interactive-fields";
import { getMessages } from "../../../../src/modules/identity/presentation/messages";
import { SetupMfa } from "../../../../src/modules/identity/presentation/setup-mfa";

const { admin, financialWorkspace, mfa, passwordChange, signIn } =
  getMessages();

export const meta = definePrototype({
  title: "Sign-in and administration",
  states: [
    { id: "default", label: "Sign in" },
    { id: "password", label: "Password change" },
    { id: "enroll", label: "Set up MFA" },
    { id: "verify", label: "Verify MFA" },
    { id: "admin", label: "Create user" },
    { id: "workspace", label: "Financial workspace" },
  ],
});

const demo = (): Promise<FormState> =>
  Promise.resolve({ error: "operationFailed" });
const demoCreate = (): Promise<FormState> =>
  Promise.resolve({ password: "sample-temporary-password" });

function Password() {
  return (
    <Panel
      title={passwordChange.temporaryTitle}
      description={passwordChange.temporaryPrompt}
    >
      <IdentityForm action={demo} label={passwordChange.submit}>
        <PasswordChangeFields />
      </IdentityForm>
    </Panel>
  );
}

function Admin() {
  return (
    <Panel title={admin.createUser} description={admin.createUserDescription}>
      <CreateAccountForm action={demoCreate} />
    </Panel>
  );
}

export default function Identity({ state }: PrototypeProps) {
  switch (state) {
    case "password":
      return <Password />;
    case "admin":
      return <Admin />;
    case "enroll":
      return (
        <Panel title={mfa.setupTitle} description={mfa.setupDescription}>
          <SetupMfa begin={demo} finish={demo} />
        </Panel>
      );
    case "verify":
      return (
        <Panel title={mfa.title} description={mfa.description}>
          <IdentityForm action={demo} label={mfa.submit}>
            <CodeField />
          </IdentityForm>
        </Panel>
      );
    case "workspace":
      return (
        <Panel
          title={financialWorkspace.title}
          description={financialWorkspace.greeting("Alex")}
        >
          <span className="text-sm text-muted-foreground">
            Conta de exemplo
          </span>
        </Panel>
      );
    default:
      return (
        <Panel title={signIn.title} description={signIn.description}>
          <IdentityForm action={demo} label={signIn.title}>
            <LoginFields />
          </IdentityForm>
        </Panel>
      );
  }
}
