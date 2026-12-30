import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { access, goToAccount } from "@/modules/identity/composition";
import {
  CodeField,
  Field,
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import {
  changeAction,
  enrollAction,
  logoutAction,
  recoverAction,
  verifyAction,
} from "../actions";
import { AdminScreen } from "./admin";

function Logout() {
  return (
    <form action={logoutAction}>
      <button className="button secondary">Sair</button>
    </form>
  );
}

function Verify() {
  return (
    <Panel
      title="Confirmar acesso"
      description="Informe o código do seu app autenticador."
    >
      <IdentityForm action={verifyAction} label="Confirmar">
        <CodeField />
      </IdentityForm>
      <Link className="text-link" href="/recuperar">
        Usar um código de recuperação
      </Link>
    </Panel>
  );
}

function Recover() {
  return (
    <Panel
      title="Recuperar acesso"
      description="Entre com sua senha e um código de recuperação guardado offline."
    >
      <IdentityForm action={recoverAction} label="Recuperar">
        <LoginFields />
        <Field label="Código de recuperação" name="code" autoComplete="off" />
      </IdentityForm>
      <Link className="text-link" href="/">
        Voltar ao login
      </Link>
    </Panel>
  );
}

function ChangePassword(props: { temporary: boolean }) {
  return (
    <Panel
      title="Trocar senha"
      description={
        props.temporary ? "Defina sua senha pessoal para continuar." : undefined
      }
    >
      <IdentityForm action={changeAction} label="Salvar nova senha">
        <Field
          label={props.temporary ? "Senha temporária" : "Senha atual"}
          name="password"
          type="password"
          autoComplete="current-password"
        />
        <Field
          label="Nova senha"
          name="replacement"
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
      <Logout />
    </Panel>
  );
}

async function Screen({ params }: PageProps<"/[screen]">) {
  const { screen } = await params;
  if (screen === "acesso") return goToAccount();
  if (screen === "verificar") return <Verify />;
  if (screen === "recuperar") return <Recover />;
  if (screen === "admin") return <AdminScreen />;
  if (screen === "financeiro") return <Financial />;
  if (screen === "configurar-mfa") return <Enrollment />;
  if (screen === "trocar-senha") return <PasswordScreen />;
  notFound();
}

async function Enrollment() {
  const actor = await access();
  if (!actor || actor.role !== "admin" || actor.temporaryPasswordUntil)
    redirect("/acesso");
  return (
    <Panel
      title="Configurar segundo fator"
      description="Use um app autenticador para proteger a conta administrativa."
    >
      <SetupMfa
        configured={actor.twoFactorEnabled}
        begin={enrollAction}
        finishUrl="/api/mfa/enroll"
        accountLink={
          <Link href="/admin" className="text-link">
            Ir ao painel
          </Link>
        }
      />
      <Logout />
    </Panel>
  );
}

async function PasswordScreen() {
  const actor = await access();
  if (!actor) redirect("/");
  if (
    actor.temporaryPasswordUntil &&
    actor.temporaryPasswordUntil <= new Date()
  )
    redirect("/");
  if (actor.role === "admin" && actor.twoFactorEnabled && !actor.mfaVerifiedAt)
    redirect("/verificar");
  return <ChangePassword temporary={!!actor.temporaryPasswordUntil} />;
}

async function Financial() {
  const actor = await access();
  if (!actor || actor.role !== "user" || actor.temporaryPasswordUntil)
    redirect("/acesso");
  return (
    <Panel
      title="Área financeira"
      description={`Olá, ${actor.name}. Você está na área compartilhada.`}
    >
      <Link className="text-link" href="/trocar-senha">
        Trocar senha
      </Link>
      <Logout />
    </Panel>
  );
}

export default function ScreenPage(props: PageProps<"/[screen]">) {
  return (
    <Suspense fallback={<p role="status">Carregando…</p>}>
      <Screen {...props} />
    </Suspense>
  );
}
