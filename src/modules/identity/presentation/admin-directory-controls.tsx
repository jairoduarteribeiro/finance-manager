"use client";

import { SearchIcon, XIcon } from "lucide-react";

import { Button } from "@/shared/presentation/ui/button";
import { Input } from "@/shared/presentation/ui/input";
import type { AdminAccountItem } from "./admin-account-list";
import { useMessages } from "./locale";

export type AccountFilter =
  "all" | "active" | "pending" | "expired" | "mfa-pending";

export function matchesAccountFilter(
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

export function summarizeAccounts(accounts: AdminAccountItem[], nowMs: number) {
  let expired = 0;
  let mfaPending = 0;
  for (const account of accounts) {
    const expiry = account.temporaryPasswordUntilIso;
    if (expiry && new Date(expiry).getTime() <= nowMs) expired += 1;
    if (!account.twoFactorEnabled) mfaPending += 1;
  }
  return { expired, mfaPending };
}

export function DirectoryControls(props: {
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
