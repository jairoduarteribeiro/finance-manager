import { SetupMfa } from "../../../../src/modules/identity/presentation/setup-mfa";
import { definePrototype, type PrototypeProps } from "@protohq/cli";
import {
  CodeField,
  Field,
  IdentityForm,
  LoginFields,
  Panel,
  type FormState,
} from "../../../../src/modules/identity/presentation/components";

import { getMessages } from "../../../../src/modules/identity/presentation/messages";

const { admin, common, financialWorkspace, mfa, passwordChange, signIn } =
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
      title={passwordChange.title}
      description={passwordChange.temporaryPrompt}
    >
      <IdentityForm action={demo} label={passwordChange.submit}>
        <Field
          label={common.temporaryPassword}
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label={passwordChange.replacement}
          name="new"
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
    </Panel>
  );
}

function Admin() {
  return (
    <Panel
      title={admin.createUser}
      description="A senha temporária é gerada ao criar a conta."
    >
      <IdentityForm action={demoCreate} label={admin.createUser}>
        <Field label={common.name} name="name" />
        <Field
          label={common.username}
          name="username"
          hint={admin.usernameHint}
        />
        <Field label={common.email} name="email" type="email" />
      </IdentityForm>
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
        <Panel title={mfa.setupTitle}>
          <SetupMfa begin={demo} finish={demo} />
        </Panel>
      );
    case "verify":
      return (
        <Panel title={mfa.title}>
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
          <span>Conta de exemplo</span>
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
