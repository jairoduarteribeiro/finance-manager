import { KeyRoundIcon, ShieldCheckIcon, UsersIcon } from "lucide-react";
import Link from "next/link";

import {
  access,
  identityPaths,
  listAccounts,
} from "@/modules/identity/composition";
import { AccountStatusBadge } from "@/modules/identity/presentation/account-status";
import { Panel } from "@/modules/identity/presentation/components";
import { ConfirmIdentityForm } from "@/modules/identity/presentation/confirm-action";
import { CreateAccountForm } from "@/modules/identity/presentation/create-account-form";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { IssueRecoveryCodes } from "@/modules/identity/presentation/recovery-codes";
import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import { createAction, resetAction } from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

function CreateAccount() {
  const { admin } = getMessages();
  return (
    <Card aria-labelledby="create-heading">
      <CardHeader>
        <CardTitle id="create-heading" className="text-xl sm:text-2xl">
          {admin.createUser}
        </CardTitle>
        <CardDescription>{admin.createUserDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <CreateAccountForm
          action={createAction}
          reverifyHref={identityPaths.verifyMfa}
        />
      </CardContent>
    </Card>
  );
}

function AccountList(props: {
  accounts: Awaited<ReturnType<typeof listAccounts>>;
  now: Date;
}) {
  const { admin } = getMessages();
  return (
    <Card aria-labelledby="accounts-heading">
      <CardHeader>
        <CardTitle
          id="accounts-heading"
          className="flex items-center gap-2 text-xl sm:text-2xl"
        >
          <UsersIcon className="size-5 text-muted-foreground" aria-hidden />
          {admin.users}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {props.accounts.length === 0 && (
          <p className="m-0 text-sm text-muted-foreground">{admin.empty}</p>
        )}
        <ul className="m-0 grid list-none divide-y divide-border p-0">
          {props.accounts.map((account) => (
            <li
              key={account.id}
              className="grid gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="grid gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-base font-semibold">
                    {account.name}
                  </strong>
                  <AccountStatusBadge
                    temporaryPasswordUntil={account.temporaryPasswordUntil}
                    now={props.now}
                  />
                </div>
                <span className="text-sm break-all text-muted-foreground">
                  {account.username} · {account.email}
                </span>
              </div>
              <ConfirmIdentityForm
                action={resetAction}
                triggerLabel={admin.resetPassword(account.name)}
                confirmTitle={admin.resetConfirmTitle(account.name)}
                confirmDescription={admin.resetConfirmDescription}
                confirmLabel={admin.resetConfirmButton}
                reverifyHref={identityPaths.verifyMfa}
              >
                <input type="hidden" name="userId" value={account.id} />
              </ConfirmIdentityForm>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

async function AdminScreen(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { admin, common, passwordChange } = getMessages();
  const [accounts, session, query] = await Promise.all([
    listAccounts(),
    access(),
    props.searchParams,
  ]);
  const now = new Date();

  return (
    <div className="grid w-full max-w-[61rem] gap-4">
      {query.status === "password-changed" && (
        <DismissibleSuccessAlert message={passwordChange.changedSuccess} />
      )}
      <Panel
        className="w-full"
        title={admin.title}
        description={session ? common.greeting(session.name) : undefined}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label={admin.manageAccount}
          >
            <Button variant="secondary" size="sm" asChild>
              <Link href={identityPaths.verifyMfa}>
                <ShieldCheckIcon aria-hidden />
                {admin.verify}
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link href={identityPaths.changePassword}>
                <KeyRoundIcon aria-hidden />
                {admin.changePassword}
              </Link>
            </Button>
          </nav>
          <LogoutButton />
        </div>
      </Panel>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <CreateAccount />
        <AccountList accounts={accounts} now={now} />
      </div>
      <Card aria-labelledby="recovery-codes-heading">
        <CardHeader>
          <CardTitle
            id="recovery-codes-heading"
            className="flex items-center gap-2 text-xl sm:text-2xl"
          >
            <KeyRoundIcon
              className="size-5 text-muted-foreground"
              aria-hidden
            />
            {admin.recoveryCodesTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <IssueRecoveryCodes
            url="/api/mfa/recovery-codes"
            label={admin.regenerateRecoveryCodes}
            description={admin.recoveryCodesDescription}
            reverifyHref={identityPaths.verifyMfa}
            secondary
            confirm={{
              title: admin.regenerateConfirmTitle,
              description: admin.regenerateConfirmDescription,
              label: admin.regenerateConfirmButton,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminPage(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <IdentityBoundary>
      <AdminScreen searchParams={props.searchParams} />
    </IdentityBoundary>
  );
}
