"use client";

import { useState, type ReactNode } from "react";

import { IdentityForm, type FormAction } from "./components";
import { RecentVerificationDialog } from "./recent-verification";

export function ChangePasswordForm(props: {
  action: FormAction;
  label: string;
  reverifyHref?: string;
  verifyAction?: FormAction;
  children: ReactNode;
}) {
  const [verifyOpen, setVerifyOpen] = useState(false);

  return (
    <>
      <IdentityForm
        action={props.action}
        label={props.label}
        reverifyHref={props.reverifyHref}
        onReverify={
          props.verifyAction
            ? () => {
                setVerifyOpen(true);
              }
            : undefined
        }
      >
        {props.children}
      </IdentityForm>
      {props.verifyAction && (
        <RecentVerificationDialog
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
          action={props.verifyAction}
          onVerified={() => {
            /* User stays on the form with typed passwords intact and can click Save. */
          }}
        />
      )}
    </>
  );
}
