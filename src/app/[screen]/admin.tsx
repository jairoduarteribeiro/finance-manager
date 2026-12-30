import Link from "next/link";
import { access, listAccounts } from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { createAction, logoutAction, resetAction } from "../actions";

function CreateAccount() {
  return (
    <section className="subpanel" aria-labelledby="create-heading">
      <h2 id="create-heading">Criar usuário</h2>
      <IdentityForm action={createAction} label="Criar usuário">
        <Field label="Nome" name="name" autoComplete="off" />
        <Field
          label="Nome de usuário"
          name="username"
          autoComplete="off"
          hint="De 8 a 20 letras minúsculas, de a a z."
        />
        <Field label="E-mail" name="email" type="email" autoComplete="off" />
      </IdentityForm>
    </section>
  );
}

function AccountList({
  accounts,
}: {
  accounts: Awaited<ReturnType<typeof listAccounts>>;
}) {
  return (
    <section className="subpanel" aria-labelledby="accounts-heading">
      <h2 id="accounts-heading">Usuários</h2>
      {accounts.length === 0 && (
        <p className="description">Nenhum usuário cadastrado.</p>
      )}
      <ul className="accounts">
        {accounts.map((account) => (
          <li key={account.id}>
            <strong>{account.name}</strong>
            <span>
              {account.username} · {account.email}
            </span>
            <IdentityForm
              action={resetAction}
              label={`Redefinir senha de ${account.name}`}
              secondary
            >
              <input type="hidden" name="userId" value={account.id} />
            </IdentityForm>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function AdminScreen() {
  const accounts = await listAccounts();
  const session = await access();
  return (
    <div className="admin">
      <Panel
        title="Administrar usuários"
        description={session ? `Olá, ${session.name}.` : undefined}
      >
        <nav className="links" aria-label="Gerenciar sua conta">
          <Link href="/verificar" className="text-link">
            Confirmar segundo fator
          </Link>
          <Link href="/trocar-senha" className="text-link">
            Trocar minha senha
          </Link>
        </nav>
        <form action={logoutAction}>
          <button className="button secondary">Sair</button>
        </form>
      </Panel>
      <div className="admin-grid">
        <CreateAccount />
        <AccountList accounts={accounts} />
      </div>
    </div>
  );
}
