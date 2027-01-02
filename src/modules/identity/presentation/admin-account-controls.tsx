"use client";

import { LockIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import type { FormAction } from "./components";
import { useMessages } from "./locale";
import {
  RecentVerificationDialog,
  RecentVerificationStatus,
} from "./recent-verification";

export function AdminAccountControls(props: {
  initialExpiresAtIso: string | null;
  changePasswordHref: string;
  verifyAction: FormAction;
  logoutSlot: React.ReactNode;
}) {
  const { admin } = useMessages();
  const [expiresAtIso, setExpiresAtIso] = useState(props.initialExpiresAtIso);
  const [verifyOpen, setVerifyOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <RecentVerificationStatus
          expiresAtIso={expiresAtIso}
          onVerifyClick={() => {
            setVerifyOpen(true);
          }}
        />
      </div>
      <nav
        className="flex flex-wrap items-center gap-2"
        aria-label={admin.manageAccount}
      >
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setVerifyOpen(true);
          }}
        >
          <ShieldCheckIcon aria-hidden />
          {admin.verify}
        </Button>
        <Button variant="secondary" size="sm" asChild>
          <Link href={props.changePasswordHref}>
            <LockIcon aria-hidden />
            {admin.changePassword}
          </Link>
        </Button>
        {props.logoutSlot}
      </nav>
      <RecentVerificationDialog
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        action={props.verifyAction}
        onVerified={(nextIso) => {
          if (nextIso) setExpiresAtIso(nextIso);
        }}
      />
    </div>
  );
}
