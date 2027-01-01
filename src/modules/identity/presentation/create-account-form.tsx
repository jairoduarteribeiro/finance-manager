"use client";

import { Loader2Icon, MailIcon, UserIcon, UserPlusIcon } from "lucide-react";
import { useActionState, useId, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import type { FormAction } from "./components";
import { FormErrorProvider, useFieldError } from "./form-error";
import { FormErrorAlert, TemporaryPasswordNotice } from "./form-feedback";
import { useMessages } from "./locale";
import { UsernameChecklistField } from "./username-field";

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
        <Label htmlFor={nameId}>
          <UserIcon className="size-3.5 text-muted-foreground" aria-hidden />
          {common.name}
        </Label>
        <Input
          id={nameId}
          name="name"
          required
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
        <Label htmlFor={emailId}>
          <MailIcon className="size-3.5 text-muted-foreground" aria-hidden />
          {common.email}
        </Label>
        <Input
          id={emailId}
          name="email"
          type="email"
          required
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

export function CreateAccountForm(props: {
  action: FormAction;
  reverifyHref?: string;
}) {
  const { admin, common } = useMessages();
  const errorId = useId();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resetKey, setResetKey] = useState(0);

  const [state, submit, pending] = useActionState(
    async (prev: Parameters<FormAction>[0], form: FormData) => {
      const result = await props.action(prev, form);
      if (result.password) {
        setName("");
        setEmail("");
        setResetKey((current) => current + 1);
      }
      return result;
    },
    {},
  );

  return (
    <form className="grid gap-4" action={submit}>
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
        />
      )}
      {state.password && <TemporaryPasswordNotice password={state.password} />}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
        ) : (
          <UserPlusIcon className="size-4" aria-hidden />
        )}
        {pending ? common.pending : admin.createUser}
      </Button>
    </form>
  );
}
