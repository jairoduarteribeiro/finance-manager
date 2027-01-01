import {
  CheckCircle2Icon,
  ClockIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { Badge } from "@/shared/presentation/ui/badge";
import { getMessages } from "./messages";

function formatExpiry(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function AccountStatusBadge(props: {
  temporaryPasswordUntil: Date | null;
  now: Date;
}) {
  const { admin } = getMessages();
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
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="warning">
          <ClockIcon aria-hidden />
          {admin.statusPending}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {admin.expiresAt(formatExpiry(props.temporaryPasswordUntil))}
        </span>
      </div>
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
  const { admin } = getMessages();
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
