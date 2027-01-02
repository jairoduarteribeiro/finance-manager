"use client";

import { Button } from "@/shared/presentation/ui/button";
import { AccountRowActions } from "./account-row-actions";
import {
  AccountStatusBadge,
  ExpiryTimestamp,
  MfaStatusBadge,
} from "./account-status";
import type { FormAction } from "./components";
import { useMessages } from "./locale";

export type AdminAccountItem = {
  id: string;
  name: string;
  username: string;
  email: string;
  temporaryPasswordUntilIso: string | null;
  twoFactorEnabled: boolean;
};

function AccountRow(props: {
  account: AdminAccountItem;
  now: Date;
  resetAction: FormAction;
  resetMfaAction: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
  onResetIssued?: (accountId: string) => void;
  onResetDismissed?: (accountId: string) => void;
}) {
  const { account } = props;
  const expiryDate = account.temporaryPasswordUntilIso
    ? new Date(account.temporaryPasswordUntilIso)
    : null;
  const showExpiry = Boolean(expiryDate && expiryDate > props.now);
  return (
    <li className="grid gap-3 py-4 first:pt-0 last:pb-0">
      <div className="grid gap-1.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <strong className="min-w-0 text-base font-semibold break-words">
            {account.name}
          </strong>
          <div className="flex flex-wrap items-center gap-1.5">
            <AccountStatusBadge
              temporaryPasswordUntil={expiryDate}
              now={props.now}
            />
            <MfaStatusBadge enabled={account.twoFactorEnabled} />
          </div>
        </div>
        <span className="text-sm break-all text-muted-foreground">
          {account.username} · {account.email}
        </span>
        {showExpiry && account.temporaryPasswordUntilIso && (
          <ExpiryTimestamp iso={account.temporaryPasswordUntilIso} />
        )}
      </div>
      <AccountRowActions
        accountId={account.id}
        accountName={account.name}
        accountUsername={account.username}
        twoFactorEnabled={account.twoFactorEnabled}
        resetAction={props.resetAction}
        resetMfaAction={props.resetMfaAction}
        reverifyHref={props.reverifyHref}
        verifyAction={props.verifyAction}
        onResetIssued={props.onResetIssued}
        onResetDismissed={props.onResetDismissed}
      />
    </li>
  );
}

export function AdminAccountList(props: {
  totalCount: number;
  accounts: AdminAccountItem[];
  now: Date;
  remaining: number;
  resetAction: FormAction;
  resetMfaAction: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
  onResetIssued?: (accountId: string) => void;
  onResetDismissed?: (accountId: string) => void;
  onShowMore: () => void;
}) {
  const { admin } = useMessages();
  if (props.totalCount === 0) {
    return (
      <div className="grid gap-1 text-sm text-muted-foreground">
        <p className="m-0 font-medium text-foreground">{admin.empty}</p>
        <p className="m-0">{admin.emptyHint}</p>
      </div>
    );
  }
  if (props.accounts.length === 0) {
    return (
      <p className="m-0 text-sm text-muted-foreground">{admin.noMatches}</p>
    );
  }

  return (
    <>
      <ul className="m-0 grid list-none divide-y divide-border p-0">
        {props.accounts.map((account) => (
          <AccountRow
            key={account.id}
            account={account}
            now={props.now}
            resetAction={props.resetAction}
            resetMfaAction={props.resetMfaAction}
            reverifyHref={props.reverifyHref}
            verifyAction={props.verifyAction}
            onResetIssued={props.onResetIssued}
            onResetDismissed={props.onResetDismissed}
          />
        ))}
      </ul>
      {props.remaining > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit self-center"
          onClick={props.onShowMore}
        >
          {admin.showMore(props.remaining)}
        </Button>
      )}
    </>
  );
}
