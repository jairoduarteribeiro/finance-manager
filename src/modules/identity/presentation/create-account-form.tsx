"use client";

import { Loader2Icon, UserPlusIcon } from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import type { FormAction } from "./components";
import { FormErrorProvider, useFieldError } from "./form-error";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import { RecentVerificationDialog } from "./recent-verification";
import { UsernameChecklistField } from "./username-field";

const MAX_NAME = 100;
const MAX_EMAIL = 254;

function CreateAccountInputs(props: {
  name: string;
  email: string;
  username?: string;
  resetKey: number;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
}) {
  const { common } = useMessages();
  const nameId = useId();
  const emailId = useId();
  const nameError = useFieldError("name");
  const emailError = useFieldError("email");

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={nameId}>{common.name}</Label>
        <Input
          id={nameId}
          name="name"
          required
          maxLength={MAX_NAME}
          autoComplete="off"
          placeholder={common.namePlaceholder}
          value={props.name}
          aria-invalid={nameError.invalid || undefined}
          aria-describedby={nameError.errorId}
          onChange={(event) => {
            props.onNameChange(event.target.value);
          }}
        />
      </div>
      <UsernameChecklistField
        key={props.resetKey}
        initialValue={props.username}
      />
      <div className="grid gap-1.5">
        <Label htmlFor={emailId}>{common.email}</Label>
        <Input
          id={emailId}
          name="email"
          type="email"
          required
          maxLength={MAX_EMAIL}
          autoComplete="off"
          placeholder={common.emailPlaceholder}
          value={props.email}
          aria-invalid={emailError.invalid || undefined}
          aria-describedby={emailError.errorId}
          onChange={(event) => {
            props.onEmailChange(event.target.value);
          }}
        />
      </div>
    </>
  );
}

function CreatedSecretBanner(props: {
  password?: string;
  targetLabel: string;
  dismissed: boolean;
  onDismiss: () => void;
}) {
  const visible = Boolean(props.password && !props.dismissed);
  return (
    <>
      <p role="status" className="sr-only">
        {visible ? props.targetLabel : ""}
      </p>
      {visible && props.password && (
        <TemporaryPasswordNotice
          password={props.password}
          targetLabel={props.targetLabel}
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

export function CreateAccountForm(props: {
  action: FormAction;
  reverifyHref?: string;
  verifyAction?: FormAction;
}) {
  const { admin, common } = useMessages();
  const errorId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const [state, submit, pending] = useActionState(
    async (prev: Parameters<FormAction>[0], form: FormData) => {
      const result = await props.action(prev, form);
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
  const targetLabel = state.createdAccount
    ? admin.temporaryPasswordFor(
        state.createdAccount.name,
        state.createdAccount.username,
      )
    : common.temporaryPassword;
  const openVerify = props.verifyAction
    ? () => {
        setVerifyOpen(true);
      }
    : undefined;

  return (
    <div className="grid gap-4">
      <CreatedSecretBanner
        password={state.password}
        targetLabel={targetLabel}
        dismissed={dismissed}
        onDismiss={() => {
          setDismissed(true);
        }}
      />
      <form ref={formRef} className="grid gap-4" action={submit} noValidate>
        <FormErrorProvider error={state.error} errorId={errorId}>
          <CreateAccountInputs
            name={name}
            email={email}
            username={state.values?.username}
            resetKey={resetKey}
            onNameChange={setName}
            onEmailChange={setEmail}
          />
        </FormErrorProvider>
        {state.error && (
          <FormErrorAlert
            id={errorId}
            error={state.error}
            reverifyHref={props.reverifyHref}
            onReverify={openVerify}
          />
        )}
        <CreateSubmitButton pending={pending} />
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
