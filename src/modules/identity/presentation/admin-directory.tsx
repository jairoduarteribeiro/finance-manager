"use client";

import { SearchIcon, UsersIcon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import { Input } from "@/shared/presentation/ui/input";
import { AdminAccountList, type AdminAccountItem } from "./admin-account-list";
import type { FormAction } from "./components";
import { useMessages } from "./locale";

export type { AdminAccountItem };

type AccountFilter = "all" | "active" | "pending" | "expired" | "mfa-pending";
const PAGE_SIZE = 20;

function matchesFilter(
  account: AdminAccountItem,
  filter: AccountFilter,
  nowMs: number,
) {
  const expiryMs = account.temporaryPasswordUntilIso
    ? new Date(account.temporaryPasswordUntilIso).getTime()
    : null;
  if (filter === "active") return expiryMs === null;
  if (filter === "pending") return expiryMs !== null && expiryMs > nowMs;
  if (filter === "expired") return expiryMs !== null && expiryMs <= nowMs;
  if (filter === "mfa-pending") return !account.twoFactorEnabled;
  return true;
}

function summarize(accounts: AdminAccountItem[], nowMs: number) {
  let expired = 0;
  let mfaPending = 0;
  for (const account of accounts) {
    const expiry = account.temporaryPasswordUntilIso;
    if (expiry && new Date(expiry).getTime() <= nowMs) expired += 1;
    if (!account.twoFactorEnabled) mfaPending += 1;
  }
  return { expired, mfaPending };
}

function DirectoryControls(props: {
  query: string;
  filter: AccountFilter;
  onQueryChange: (value: string) => void;
  onFilterChange: (value: AccountFilter) => void;
}) {
  const { admin } = useMessages();
  const options: { id: AccountFilter; label: string }[] = [
    { id: "all", label: admin.filterAll },
    { id: "active", label: admin.filterActive },
    { id: "pending", label: admin.filterPending },
    { id: "expired", label: admin.filterExpired },
    { id: "mfa-pending", label: admin.filterMfaPending },
  ];

  return (
    <div className="grid gap-2.5">
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={props.query}
          aria-label={admin.searchLabel}
          placeholder={admin.searchPlaceholder}
          className="pr-11 pl-9"
          onChange={(event) => {
            props.onQueryChange(event.target.value);
          }}
        />
        {props.query && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1 -translate-y-1/2"
            aria-label={admin.clearSearch}
            onClick={() => {
              props.onQueryChange("");
            }}
          >
            <XIcon className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      <div
        role="group"
        aria-label={admin.searchLabel}
        className="flex flex-wrap gap-1.5"
      >
        {options.map((option) => (
          <Button
            key={option.id}
            type="button"
            size="sm"
            variant={props.filter === option.id ? "default" : "secondary"}
            aria-pressed={props.filter === option.id}
            onClick={() => {
              props.onFilterChange(option.id);
            }}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function DirectoryHeader(props: {
  accounts: AdminAccountItem[];
  nowMs: number;
}) {
  const { admin } = useMessages();
  const summary = useMemo(
    () => summarize(props.accounts, props.nowMs),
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
  const now = useMemo(() => new Date(props.nowIso), [props.nowIso]);
  const nowMs = now.getTime();
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return props.accounts.filter((account) => {
      if (!matchesFilter(account, filter, nowMs)) return false;
      if (!term) return true;
      return (
        account.name.toLowerCase().includes(term) ||
        account.username.toLowerCase().includes(term) ||
        account.email.toLowerCase().includes(term)
      );
    });
  }, [props.accounts, filter, query, nowMs]);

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
          onShowMore={() => {
            setLimit((current) => current + PAGE_SIZE);
          }}
        />
      </CardContent>
    </Card>
  );
}
