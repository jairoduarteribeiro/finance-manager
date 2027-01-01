"use client";

import { useActionState, useRef, type ReactNode } from "react";

import type { FormAction } from "./components";
import { ConfirmSubmitButton } from "./confirm-dialog";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";

export function ConfirmIdentityForm(props: {
  action: FormAction;
  triggerLabel: string;
  confirmTitle: string;
  confirmDescription: string;
  confirmLabel: string;
  reverifyHref?: string;
  children?: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, submit, pending] = useActionState(props.action, {});

  return (
    <div className="grid gap-2">
      <form ref={formRef} action={submit} className="grid gap-2">
        {props.children}
        <ConfirmSubmitButton
          label={props.triggerLabel}
          pending={pending}
          size="sm"
          confirmTitle={props.confirmTitle}
          confirmDescription={props.confirmDescription}
          confirmLabel={props.confirmLabel}
          onConfirm={() => {
            formRef.current?.requestSubmit();
          }}
        />
      </form>
      {state.error && (
        <FormErrorAlert error={state.error} reverifyHref={props.reverifyHref} />
      )}
      {state.password && <TemporaryPasswordNotice password={state.password} />}
    </div>
  );
}
