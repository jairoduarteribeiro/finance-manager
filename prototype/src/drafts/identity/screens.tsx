import {
  InfoIcon,
  LifeBuoyIcon,
  LockIcon,
  LogOutIcon,
  ShieldCheckIcon,
  UserPlusIcon,
} from "lucide-react";

import { AdminDirectory } from "../../../../src/modules/identity/presentation/admin-directory";
import type { FormState } from "../../../../src/modules/identity/presentation/components";
import { CreateAccountForm } from "../../../../src/modules/identity/presentation/create-account-form";
import { getMessages } from "../../../../src/modules/identity/presentation/messages";
import { RecoveryCodesCard } from "../../../../src/modules/identity/presentation/recovery-codes";
import { WorkspaceRecoverySection } from "../../../../src/modules/identity/presentation/workspace-recovery-section";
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

const { admin, common, financialWorkspace, passwordChange } = getMessages();

const SAMPLE_NOW_ISO = "2027-01-01T12:00:00Z";
const SAMPLE_ACCOUNTS = [
  {
    id: "sample-active",
    name: "Maria Silva",
    username: "mariasilva",
    email: "maria@exemplo.com",
    temporaryPasswordUntilIso: null,
    twoFactorEnabled: true,
  },
  {
    id: "sample-pending",
    name: "Joao Santos",
    username: "joaosantos",
    email: "joao@exemplo.com",
    temporaryPasswordUntilIso: "2027-01-02T12:00:00Z",
    twoFactorEnabled: false,
  },
];

const demoCreate = (): Promise<FormState> =>
  Promise.resolve({
    password: "sample-temporary-password",
    createdAccount: { name: "Maria Silva", username: "mariasilva" },
  });

export function AdminPanel() {
  return (
    <div className="grid w-full max-w-[65rem] gap-5">
      <header className="grid gap-3 border-b border-border pb-4">
        <div className="grid gap-1">
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {admin.title}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            {common.greeting("Operator")}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" size="sm" type="button">
            <ShieldCheckIcon aria-hidden />
            {admin.verify}
          </Button>
          <Button variant="secondary" size="sm" type="button">
            <LockIcon aria-hidden />
            {admin.changePassword}
          </Button>
          <Button variant="outline" size="sm" type="button">
            <LogOutIcon aria-hidden />
            {common.signOut}
          </Button>
        </div>
      </header>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlusIcon
                className="size-5 text-muted-foreground"
                aria-hidden
              />
              {admin.createUser}
            </CardTitle>
            <CardDescription>{admin.createUserDescription}</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateAccountForm action={demoCreate} />
          </CardContent>
        </Card>
        <AdminDirectory
          accounts={SAMPLE_ACCOUNTS}
          nowIso={SAMPLE_NOW_ISO}
          resetAction={demoCreate}
          resetMfaAction={demoCreate}
        />
      </div>
      <RecoveryCodesCard
        headingId="proto-admin-recovery-codes"
        remainingCount={8}
      />
    </div>
  );
}

export function WorkspacePanel() {
  return (
    <div className="grid w-full max-w-[44rem] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div className="grid gap-1">
          <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {financialWorkspace.title}
          </h1>
          <p className="m-0 text-sm text-muted-foreground">
            {financialWorkspace.greeting("Alex")}
          </p>
        </div>
        <nav
          className="flex flex-wrap items-center gap-2"
          aria-label={financialWorkspace.manageAccount}
        >
          <Button variant="secondary" size="sm" type="button">
            <LockIcon aria-hidden />
            {passwordChange.title}
          </Button>
          <Button variant="outline" size="sm" type="button">
            <LogOutIcon aria-hidden />
            {common.signOut}
          </Button>
        </nav>
      </header>
      <Alert>
        <InfoIcon aria-hidden />
        <AlertDescription className="mt-0">
          {financialWorkspace.sharedScopeNotice}
        </AlertDescription>
      </Alert>
      <WorkspaceRecoverySection
        headingId="proto-workspace-recovery-codes"
        remainingCount={8}
      />
      <footer className="flex items-start gap-2 text-xs text-muted-foreground">
        <LifeBuoyIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>{financialWorkspace.helpFooter}</span>
      </footer>
    </div>
  );
}
