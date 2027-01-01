import Link from "next/link";
import {
  access,
  identityPaths,
  listAccounts,
} from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { IssueRecoveryCodes } from "@/modules/identity/presentation/recovery-codes";
import { getMessages } from "@/modules/identity/presentation/messages";
import { createAction, resetAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

function CreateAccount() {
  const { admin, common } = getMessages();
  return (
    <section className="subpanel" aria-labelledby="create-heading">
      <h2 id="create-heading">{admin.createUser}</h2>
      <IdentityForm
        action={createAction}
        label={admin.createUser}
        reverifyHref={identityPaths.verifyMfa}
      >
        <Field label={common.name} name="name" autoComplete="off" />
        <Field
          label={common.username}
          name="username"
          autoComplete="off"
          hint={admin.usernameHint}
        />
        <Field
          label={common.email}
          name="email"
          type="email"
          autoComplete="off"
        />
      </IdentityForm>
    </section>
  );
}

function AccountList({
  accounts,
}: {
  accounts: Awaited<ReturnType<typeof listAccounts>>;
}) {
  const { admin } = getMessages();
  return (
    <section className="subpanel" aria-labelledby="accounts-heading">
      <h2 id="accounts-heading">{admin.users}</h2>
      {accounts.length === 0 && <p className="description">{admin.empty}</p>}
      <ul className="accounts">
        {accounts.map((account) => (
          <li key={account.id}>
            <strong>{account.name}</strong>
            <span>
              {account.username} · {account.email}
            </span>
            <IdentityForm
              action={resetAction}
              label={admin.resetPassword(account.name)}
              secondary
              reverifyHref={identityPaths.verifyMfa}
            >
              <input type="hidden" name="userId" value={account.id} />
            </IdentityForm>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function AdminScreen() {
  const { admin, common } = getMessages();
  const accounts = await listAccounts();
  const session = await access();
  return (
    <div className="admin">
      <Panel
        title={admin.title}
        description={session ? common.greeting(session.name) : undefined}
      >
        <nav className="links" aria-label={admin.manageAccount}>
          <Link href={identityPaths.verifyMfa} className="text-link">
            {admin.verify}
          </Link>
          <Link href={identityPaths.changePassword} className="text-link">
            {admin.changePassword}
          </Link>
        </nav>
        <LogoutButton />
      </Panel>
      <div className="admin-grid">
        <CreateAccount />
        <AccountList accounts={accounts} />
      </div>
      <section
        className="subpanel"
        aria-labelledby="recovery-codes-heading"
        style={{ marginTop: "1rem" }}
      >
        <h2 id="recovery-codes-heading">{admin.recoveryCodesTitle}</h2>
        <IssueRecoveryCodes
          url="/api/mfa/recovery-codes"
          label={admin.regenerateRecoveryCodes}
          description={admin.recoveryCodesDescription}
          reverifyHref={identityPaths.verifyMfa}
          secondary
        />
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <IdentityBoundary>
      <AdminScreen />
    </IdentityBoundary>
  );
}
