"use client";

import { ChevronDownIcon, KeyRoundIcon, ShieldAlertIcon } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/shared/presentation/ui/badge";
import { Button } from "@/shared/presentation/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";
import type { FormAction } from "./components";
import { useMessages } from "./locale";
import { IssueRecoveryCodes } from "./recovery-codes";

const LOW_RECOVERY_THRESHOLD = 2;

export function WorkspaceRecoverySection(props: {
  headingId: string;
  remainingCount: number;
  reverifyHref?: string;
  verifyAction?: FormAction;
}) {
  const { mfa } = useMessages();
  const isLow = props.remainingCount <= LOW_RECOVERY_THRESHOLD;
  const [expanded, setExpanded] = useState(isLow);

  return (
    <Card aria-labelledby={props.headingId}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle
              id={props.headingId}
              className="flex items-center gap-2 text-lg sm:text-xl"
            >
              <KeyRoundIcon
                className="size-4 text-muted-foreground"
                aria-hidden
              />
              {mfa.recoveryCodesTitle}
            </CardTitle>
            <Badge variant={isLow ? "warning" : "success"}>
              {isLow && <ShieldAlertIcon aria-hidden />}
              {mfa.recoveryCodesCountActive(props.remainingCount)}
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            onClick={() => {
              setExpanded((current) => !current);
            }}
          >
            {mfa.manageRecoveryCodes}
            <ChevronDownIcon
              className={
                expanded
                  ? "size-4 rotate-180 transition-transform"
                  : "size-4 transition-transform"
              }
              aria-hidden
            />
          </Button>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent>
          {isLow && (
            <p className="m-0 text-sm text-warning">
              {mfa.recoveryCodesLowWarning}
            </p>
          )}
          <IssueRecoveryCodes
            url="/api/mfa/recovery-codes"
            label={mfa.regenerateRecoveryCodes}
            description={mfa.recoveryCodesDescription}
            reverifyHref={props.reverifyHref}
            verifyAction={props.verifyAction}
            secondary
            confirm={{
              title: mfa.regenerateConfirmTitle,
              description: mfa.regenerateConfirmDescription,
              label: mfa.regenerateConfirmButton,
            }}
          />
        </CardContent>
      )}
    </Card>
  );
}
