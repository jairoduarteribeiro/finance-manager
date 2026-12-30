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

export const meta = definePrototype({
  title: "Entrada e administração",
  states: [
    { id: "default", label: "Entrar" },
    { id: "password", label: "Troca de senha" },
    { id: "enroll", label: "Configurar MFA" },
    { id: "verify", label: "Confirmar MFA" },
    { id: "admin", label: "Cadastrar usuário" },
    { id: "workspace", label: "Área financeira" },
  ],
});

const demo = (): Promise<FormState> =>
  Promise.resolve({ error: "Exemplo para revisão de interface." });
const demoCreate = (): Promise<FormState> =>
  Promise.resolve({ password: "Exemplo-privado-de-interface" });

function Password() {
  return (
    <Panel
      title="Trocar senha"
      description="Defina sua senha pessoal para continuar."
    >
      <IdentityForm action={demo} label="Salvar nova senha">
        <Field
          label="Senha temporária"
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label="Nova senha"
          name="new"
          type="password"
          autoComplete="new-password"
          hint="De 15 a 128 caracteres."
        />
        <Field
          label="Confirme a nova senha"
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
      title="Criar usuário"
      description="A senha temporária é gerada ao criar a conta."
    >
      <IdentityForm action={demoCreate} label="Criar usuário">
        <Field label="Nome" name="name" />
        <Field
          label="Nome de usuário"
          name="username"
          hint="De 8 a 20 letras minúsculas, de a a z."
        />
        <Field label="E-mail" name="email" type="email" />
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
        <Panel title="Configurar segundo fator">
          <SetupMfa begin={demo} finish={demo} />
        </Panel>
      );
    case "verify":
      return (
        <Panel title="Confirmar acesso">
          <IdentityForm action={demo} label="Confirmar">
            <CodeField />
          </IdentityForm>
        </Panel>
      );
    case "workspace":
      return (
        <Panel
          title="Área financeira"
          description="Olá, Alex. Você está na área compartilhada."
        >
          <span>Conta de exemplo</span>
        </Panel>
      );
    default:
      return (
        <Panel
          title="Entrar"
          description="Acesse sua conta no Finance Manager."
        >
          <IdentityForm action={demo} label="Entrar">
            <LoginFields />
          </IdentityForm>
        </Panel>
      );
  }
}
