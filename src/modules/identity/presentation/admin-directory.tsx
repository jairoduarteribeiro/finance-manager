"use client";

import { UsersIcon } from "lucide-react";
import { useMemo, useState } from "react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import { AdminAccountList, type AdminAccountItem } from "./admin-account-list";
import {
  DirectoryControls,
  matchesAccountFilter,
  summarizeAccounts,
  type AccountFilter,
} from "./admin-directory-controls";
import type { FormAction } from "./components";
import { useMessages } from "./locale";

export type { AdminAccountItem };

const PAGE_SIZE = 20;

function matchesSearch(account: AdminAccountItem, term: string) {
  if (!term) return true;
  return (
    account.name.toLowerCase().includes(term) ||
    account.username.toLowerCase().includes(term) ||
    account.email.toLowerCase().includes(term)
  );
}

function DirectoryHeader(props: {
  accounts: AdminAccountItem[];
  nowMs: number;
}) {
  const { admin } = useMessages();
  const summary = useMemo(
    () => summarizeAccounts(props.accounts, props.nowMs),
    [props.accounts, props.nowMs],
  );
  const parts = [
    admin.usersCount(props.accounts.length),
    ...(summary.expired > 0 ? [admin.summaryExpired(summary.expired)] : []),
    ...(summary.mfaPending > 0
      ? [admin.summaryMfaPending(summary.mfaPending)]
      : []),
  ];
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <CardTitle id="accounts-heading" className="flex items-center gap-2">
        <UsersIcon className="size-5 text-muted-foreground" aria-hidden />
        {admin.users}
      </CardTitle>
      <span className="text-xs text-muted-foreground tabular-nums">
        {parts.join(" · ")}
      </span>
    </div>
  );
}

export function AdminDirectory(props: {
  accounts: AdminAccountItem[];
  nowIso: string;
  resetAction: FormAction;
  resetMfaAction: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AccountFilter>("all");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const now = useMemo(() => new Date(props.nowIso), [props.nowIso]);
  const nowMs = now.getTime();
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const pinned = new Set(pinnedIds);
    return props.accounts.filter((account) => {
      if (pinned.has(account.id)) return true;
      return (
        matchesAccountFilter(account, filter, nowMs) &&
        matchesSearch(account, term)
      );
    });
  }, [props.accounts, filter, query, nowMs, pinnedIds]);

  const visible = filtered.slice(0, limit);
  const remaining = filtered.length - visible.length;

  return (
    <Card aria-labelledby="accounts-heading">
      <CardHeader className="gap-3">
        <DirectoryHeader accounts={props.accounts} nowMs={nowMs} />
        {props.accounts.length > 0 && (
          <DirectoryControls
            query={query}
            filter={filter}
            onQueryChange={(value) => {
              setQuery(value);
              setLimit(PAGE_SIZE);
            }}
            onFilterChange={(value) => {
              setFilter(value);
              setLimit(PAGE_SIZE);
            }}
          />
        )}
      </CardHeader>
      <CardContent>
        <AdminAccountList
          totalCount={props.accounts.length}
          accounts={visible}
          now={now}
          remaining={remaining}
          resetAction={props.resetAction}
          resetMfaAction={props.resetMfaAction}
          reverifyHref={props.reverifyHref}
          verifyAction={props.verifyAction}
          onResetIssued={(accountId) => {
            setPinnedIds((current) =>
              current.includes(accountId) ? current : [...current, accountId],
            );
          }}
          onResetDismissed={(accountId) => {
            setPinnedIds((current) => current.filter((id) => id !== accountId));
          }}
          onShowMore={() => {
            setLimit((current) => current + PAGE_SIZE);
          }}
        />
      </CardContent>
    </Card>
  );
}
