import {
  KeyRoundIcon,
  LogOutIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";

import {
  AccountStatusBadge,
  MfaStatusBadge,
} from "../../../../src/modules/identity/presentation/account-status";
import {
  Panel,
  type FormState,
} from "../../../../src/modules/identity/presentation/components";
import { ConfirmIdentityForm } from "../../../../src/modules/identity/presentation/confirm-action";
import { CreateAccountForm } from "../../../../src/modules/identity/presentation/create-account-form";
import { getMessages } from "../../../../src/modules/identity/presentation/messages";
import { RecoveryCodesCard } from "../../../../src/modules/identity/presentation/recovery-codes";
import {
  Alert,
  AlertDescription,
} from "../../../../src/shared/presentation/ui/alert";
import { Button } from "../../../../src/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../../src/shared/presentation/ui/card";
import { Separator } from "../../../../src/shared/presentation/ui/separator";

const { admin, common, financialWorkspace, mfa, passwordChange } =
  getMessages();

const SAMPLE_NOW = new Date("2027-01-01T12:00:00Z");
const SAMPLE_ACCOUNTS = [
  {
    id: "sample-active",
    name: "Maria Silva",
    username: "mariasilva",
    email: "maria@exemplo.com",
    temporaryPasswordUntil: null,
    twoFactorEnabled: true,
  },
  {
    id: "sample-pending",
    name: "Joao Santos",
    username: "joaosantos",
    email: "joao@exemplo.com",
    temporaryPasswordUntil: new Date("2027-01-02T12:00:00Z"),
    twoFactorEnabled: false,
  },
];

const demoCreate = (): Promise<FormState> =>
  Promise.resolve({ password: "sample-temporary-password" });

function AdminAccountRow(props: { account: (typeof SAMPLE_ACCOUNTS)[number] }) {
  const { account } = props;
  return (
    <li className="grid gap-3 py-4 first:pt-0 last:pb-0">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-base font-semibold">{account.name}</strong>
          <div className="flex flex-wrap items-center gap-2">
            <AccountStatusBadge
              temporaryPasswordUntil={account.temporaryPasswordUntil}
              now={SAMPLE_NOW}
            />
            <MfaStatusBadge enabled={account.twoFactorEnabled} />
          </div>
        </div>
        <span className="text-sm break-all text-muted-foreground">
          {account.username} · {account.email}
        </span>
      </div>
      <div className="grid gap-2">
        <ConfirmIdentityForm
          action={demoCreate}
          triggerLabel={admin.resetPassword(account.name)}
          confirmTitle={admin.resetConfirmTitle(account.name)}
          confirmDescription={admin.resetConfirmDescription}
          confirmLabel={admin.resetConfirmButton}
        />
        {account.twoFactorEnabled && (
          <ConfirmIdentityForm
            action={demoCreate}
            triggerLabel={admin.resetMfa(account.name)}
            confirmTitle={admin.resetMfaConfirmTitle(account.name)}
            confirmDescription={admin.resetMfaConfirmDescription}
            confirmLabel={admin.resetMfaConfirmButton}
          />
        )}
      </div>
    </li>
  );
}

export function AdminPanel() {
  return (
    <div className="grid w-full max-w-[61rem] gap-4">
      <Panel
        className="w-full"
        title={admin.title}
        description={common.greeting("Operator")}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label={admin.manageAccount}
          >
            <Button variant="secondary" size="sm" type="button">
              <ShieldCheckIcon aria-hidden />
              {admin.verify}
            </Button>
            <Button variant="secondary" size="sm" type="button">
              <KeyRoundIcon aria-hidden />
              {admin.changePassword}
            </Button>
          </nav>
          <Button variant="ghost" size="sm" type="button">
            <LogOutIcon aria-hidden />
            {common.signOut}
          </Button>
        </div>
      </Panel>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl">
              {admin.createUser}
            </CardTitle>
            <CardDescription>{admin.createUserDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateAccountForm action={demoCreate} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl sm:text-2xl">
              <UsersIcon className="size-5 text-muted-foreground" aria-hidden />
              {admin.users}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="m-0 grid list-none divide-y divide-border p-0">
              {SAMPLE_ACCOUNTS.map((account) => (
                <AdminAccountRow key={account.id} account={account} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      <RecoveryCodesCard headingId="proto-admin-recovery-codes" />
    </div>
  );
}

export function WorkspacePanel() {
  return (
    <div className="grid w-full max-w-[36rem] gap-4">
      <Panel
        className="w-full"
        title={financialWorkspace.title}
        description={financialWorkspace.greeting("Alex")}
      >
        <Alert>
          <SparklesIcon aria-hidden />
          <AlertDescription className="mt-0">
            {financialWorkspace.placeholderNotice}
          </AlertDescription>
        </Alert>
        <Separator />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            className="flex flex-wrap items-center gap-2"
            aria-label={financialWorkspace.manageAccount}
          >
            <Button variant="secondary" size="sm" type="button">
              <ShieldCheckIcon aria-hidden />
              {mfa.verify}
            </Button>
            <Button variant="secondary" size="sm" type="button">
              <KeyRoundIcon aria-hidden />
              {passwordChange.title}
            </Button>
          </nav>
          <Button variant="ghost" size="sm" type="button">
            <LogOutIcon aria-hidden />
            {common.signOut}
          </Button>
        </div>
      </Panel>
      <RecoveryCodesCard headingId="proto-workspace-recovery-codes" />
    </div>
  );
}
