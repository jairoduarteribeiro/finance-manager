"use client";

import {
  CheckCircle2Icon,
  ClockIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { useSyncExternalStore } from "react";

import { Badge } from "@/shared/presentation/ui/badge";
import { useMessages } from "./locale";

const emptySubscribe = () => () => undefined;

function formatExpiry(date: Date, timeZone?: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(timeZone ? { timeZone, timeZoneName: "short" } : {}),
  }).format(date);
}

export function ExpiryTimestamp(props: { iso: string }) {
  const { admin } = useMessages();
  const label = useSyncExternalStore(
    emptySubscribe,
    () => formatExpiry(new Date(props.iso)),
    () => formatExpiry(new Date(props.iso), "UTC"),
  );

  return (
    <time
      dateTime={props.iso}
      className="text-xs text-muted-foreground tabular-nums"
    >
      {admin.expiresAt(label)}
    </time>
  );
}

export function AccountStatusBadge(props: {
  temporaryPasswordUntil: Date | null;
  now: Date;
}) {
  const { admin } = useMessages();
  if (!props.temporaryPasswordUntil) {
    return (
      <Badge variant="success">
        <CheckCircle2Icon aria-hidden />
        {admin.statusActive}
      </Badge>
    );
  }
  if (props.temporaryPasswordUntil > props.now) {
    return (
      <Badge variant="warning">
        <ClockIcon aria-hidden />
        {admin.statusPending}
      </Badge>
    );
  }
  return (
    <Badge variant="destructive">
      <ShieldAlertIcon aria-hidden />
      {admin.statusExpired}
    </Badge>
  );
}

export function MfaStatusBadge(props: { enabled: boolean }) {
  const { admin } = useMessages();
  if (props.enabled) {
    return (
      <Badge variant="success">
        <ShieldCheckIcon aria-hidden />
        {admin.mfaActive}
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <ShieldAlertIcon aria-hidden />
      {admin.mfaPending}
    </Badge>
  );
}
