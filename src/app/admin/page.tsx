import { UserPlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  access,
  destinationWithReason,
  identityPaths,
  listAccounts,
  recentVerificationExpiresAt,
  verifyMfaPath,
} from "@/modules/identity/composition";
import { AdminAccountControls } from "@/modules/identity/presentation/admin-account-controls";
import {
  AdminDirectory,
  type AdminAccountItem,
} from "@/modules/identity/presentation/admin-directory";
import { CreateAccountForm } from "@/modules/identity/presentation/create-account-form";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { getMessages } from "@/modules/identity/presentation/messages";
import { RecoveryCodesCard } from "@/modules/identity/presentation/recovery-codes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import {
  createAction,
  resetAction,
  resetMfaAction,
  verifyInlineAction,
} from "../actions";
import { IdentityBoundary, LogoutButton } from "../identity-ui";

export const metadata: Metadata = {
  title: getMessages().admin.title,
};

function AdminHeader(props: { name: string; expiresAtIso: string | null }) {
  const { admin, common } = getMessages();
  return (
    <header className="grid gap-3 border-b border-border pb-4">
      <div className="grid gap-1">
        <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {admin.title}
        </h1>
        <p className="m-0 text-sm text-muted-foreground">
          {common.greeting(props.name)}
        </p>
      </div>
      <AdminAccountControls
        initialExpiresAtIso={props.expiresAtIso}
        changePasswordHref={identityPaths.changePassword}
        verifyAction={verifyInlineAction}
        logoutSlot={<LogoutButton variant="outline" size="sm" />}
      />
    </header>
  );
}

function CreateAccountCard(props: { reverifyHref: string }) {
  const { admin } = getMessages();
  return (
    <Card aria-labelledby="create-heading" className="lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle id="create-heading" className="flex items-center gap-2">
          <UserPlusIcon className="size-5 text-muted-foreground" aria-hidden />
          {admin.createUser}
        </CardTitle>
        <CardDescription>{admin.createUserDescription}</CardDescription>
      </CardHeader>
      <CardContent>
        <CreateAccountForm
          action={createAction}
          reverifyHref={props.reverifyHref}
          verifyAction={verifyInlineAction}
        />
      </CardContent>
    </Card>
  );
}

function PersonalAccountSection(props: {
  remainingCount: number;
  reverifyHref: string;
}) {
  const { admin } = getMessages();
  return (
    <section aria-labelledby="personal-account-heading" className="grid gap-3">
      <div className="grid gap-0.5">
        <h2
          id="personal-account-heading"
          className="m-0 text-base font-semibold text-foreground"
        >
          {admin.manageAccount}
        </h2>
        <p className="m-0 text-sm text-muted-foreground">
          {admin.personalAccountDescription}
        </p>
      </div>
      <RecoveryCodesCard
        headingId="recovery-codes-heading"
        remainingCount={props.remainingCount}
        reverifyHref={props.reverifyHref}
        verifyAction={verifyInlineAction}
      />
    </section>
  );
}

async function AdminScreen(props: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { passwordChange } = getMessages();
  const [session, query] = await Promise.all([access(), props.searchParams]);
  if (!session) redirect(identityPaths.signIn);
  const target = destinationWithReason(session, new Date());
  if (target !== identityPaths.admin) redirect(target);

  const accounts = await listAccounts(session);
  const items: AdminAccountItem[] = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    username: account.username,
    email: account.email,
    temporaryPasswordUntilIso: account.temporaryPasswordUntil
      ? account.temporaryPasswordUntil.toISOString()
      : null,
    twoFactorEnabled: account.twoFactorEnabled,
  }));
  const reverifyHref = verifyMfaPath(identityPaths.admin);
  const verifiedUntil = recentVerificationExpiresAt(session);

  return (
    <div className="grid w-full gap-5">
      {query.status === "password-changed" && (
        <DismissibleSuccessAlert
          message={passwordChange.changedSuccess}
          clearParam="status"
        />
      )}
      <AdminHeader
        name={session.name}
        expiresAtIso={verifiedUntil ? verifiedUntil.toISOString() : null}
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(20rem,2fr)_minmax(0,3fr)]">
        <CreateAccountCard reverifyHref={reverifyHref} />
        <AdminDirectory
          accounts={items}
          nowIso={new Date().toISOString()}
          resetAction={resetAction}
          resetMfaAction={resetMfaAction}
          reverifyHref={reverifyHref}
          verifyAction={verifyInlineAction}
        />
      </div>
      <PersonalAccountSection
        remainingCount={session.recoveryCodeCount}
        reverifyHref={reverifyHref}
      />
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
