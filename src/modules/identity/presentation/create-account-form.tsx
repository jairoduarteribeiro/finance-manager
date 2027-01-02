"use client";

import { Loader2Icon, UserPlusIcon } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import type { FormAction } from "./components";
import { CreateAccountInputs } from "./create-account-inputs";
import { FormErrorProvider } from "./form-error";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import { RecentVerificationDialog } from "./recent-verification";

function CreatedSecretBanner(props: {
  password?: string;
  createdAccount?: { name: string; username: string };
  dismissed: boolean;
  onDismiss: () => void;
}) {
  const { admin, common } = useMessages();
  const visible = Boolean(props.password && !props.dismissed);
  const targetLabel = props.createdAccount
    ? admin.temporaryPasswordFor(
        props.createdAccount.name,
        props.createdAccount.username,
      )
    : common.temporaryPassword;
  return (
    <>
      <p role="status" className="sr-only">
        {visible ? targetLabel : ""}
      </p>
      {visible && props.password && (
        <TemporaryPasswordNotice
          password={props.password}
          targetLabel={targetLabel}
          primaryCopy
          autoFocus
          onDismiss={props.onDismiss}
        />
      )}
    </>
  );
}

function CreateSubmitButton(props: { pending: boolean }) {
  const { admin, common } = useMessages();
  return (
    <Button type="submit" disabled={props.pending} className="w-full">
      {props.pending ? (
        <Loader2Icon
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      ) : (
        <UserPlusIcon className="size-4" aria-hidden />
      )}
      {props.pending ? common.pending : admin.createUser}
    </Button>
  );
}

function useCreateAccountForm(action: FormAction) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [state, submit, pending] = useActionState(
    async (prev: Parameters<FormAction>[0], form: FormData) => {
      const result = await action(prev, form);
      if (result.password) {
        setName("");
        setEmail("");
        setDismissed(false);
        setResetKey((current) => current + 1);
      }
      return result;
    },
    {},
  );
  return {
    values: { name, email, resetKey, dismissed },
    setName,
    setEmail,
    setDismissed,
    state,
    submit,
    pending,
  };
}

export function CreateAccountForm(props: {
  action: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
}) {
  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const form = useCreateAccountForm(props.action);
  const openVerify = props.verifyAction
    ? () => {
        setVerifyOpen(true);
      }
    : undefined;

  return (
    <div className="grid gap-4">
      <CreatedSecretBanner
        password={form.state.password}
        createdAccount={form.state.createdAccount}
        dismissed={form.values.dismissed}
        onDismiss={() => {
          form.setDismissed(true);
        }}
      />
      <form
        ref={formRef}
        className="grid gap-4"
        action={form.submit}
        noValidate
      >
        <FormErrorProvider error={form.state.error} errorId={errorId}>
          <CreateAccountInputs
            name={form.values.name}
            email={form.values.email}
            username={form.state.values?.username}
            resetKey={form.values.resetKey}
            onNameChange={form.setName}
            onEmailChange={form.setEmail}
          />
        </FormErrorProvider>
        {form.state.error && (
          <FormErrorAlert
            id={errorId}
            error={form.state.error}
            reverifyHref={props.reverifyHref}
            onReverify={openVerify}
          />
        )}
        <CreateSubmitButton pending={form.pending} />
      </form>
      {props.verifyAction && (
        <RecentVerificationDialog
          open={verifyOpen}
          onOpenChange={setVerifyOpen}
          action={props.verifyAction}
          onVerified={() => {
            formRef.current?.requestSubmit();
          }}
        />
      )}
    </div>
  );
}
