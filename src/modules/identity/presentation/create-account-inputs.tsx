"use client";

import { useId } from "react";

import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import { useFieldError } from "./form-error";
import { useMessages } from "./locale";
import { UsernameChecklistField } from "./username-field";

const MAX_NAME = 100;
const MAX_EMAIL = 254;

export function CreateAccountInputs(props: {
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
