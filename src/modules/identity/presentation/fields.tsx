"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { cn } from "@/shared/presentation/lib/utils";
import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import {
  mergeDescribedBy,
  useFieldError,
  useFormContextState,
} from "./form-error";
import { useMessages } from "./locale";
import { PasswordInput } from "./password-input";

function useSyncedFieldValue(serverValue?: string) {
  const [controlledValue, setControlledValue] = useState(serverValue ?? "");
  const prevServerValue = useRef(serverValue);

  useEffect(() => {
    if (serverValue !== undefined && serverValue !== prevServerValue.current) {
      prevServerValue.current = serverValue;
      setControlledValue(serverValue);
    }
  }, [serverValue]);

  return [controlledValue, setControlledValue] as const;
}

type FieldProps = {
  label: string;
  name: string;
  autoComplete?: string;
  type?: string;
  hint?: string;
  placeholder?: string;
  defaultValue?: string;
  icon?: ReactNode;
  autoCapitalize?: "none" | "off" | "on";
  autoCorrect?: "off" | "on";
  spellCheck?: boolean;
  enterKeyHint?: "next" | "go" | "done" | "send";
  maxLength?: number;
  disabled?: boolean;
  inputClassName?: string;
  onValueChange?: (value: string) => void;
};

export function Field(props: FieldProps) {
  const id = useId();
  const fieldError = useFieldError(props.name);
  const { values, onFieldChange } = useFormContextState();
  const hintId = props.hint ? `${id}-hint` : undefined;
  const isPassword = props.type === "password";
  const [value, setValue] = useSyncedFieldValue(
    values?.[props.name] ?? props.defaultValue,
  );
  const commonProps = {
    id,
    required: true,
    name: props.name,
    autoComplete: props.autoComplete,
    placeholder: props.placeholder,
    disabled: props.disabled,
    maxLength: props.maxLength,
    enterKeyHint: props.enterKeyHint,
    "aria-invalid": fieldError.invalid || undefined,
    "aria-describedby": mergeDescribedBy(hintId, fieldError.errorId),
  };

  function handleChange(next: string) {
    if (!isPassword) setValue(next);
    onFieldChange?.();
    props.onValueChange?.(next);
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        {props.icon}
        {props.label}
      </Label>
      {isPassword ? (
        <PasswordInput
          {...commonProps}
          fieldLabel={props.label}
          className={props.inputClassName}
          onChange={(event) => {
            handleChange(event.target.value);
          }}
        />
      ) : (
        <Input
          {...commonProps}
          type={props.type ?? "text"}
          value={value}
          autoCapitalize={props.autoCapitalize}
          autoCorrect={props.autoCorrect}
          spellCheck={props.spellCheck}
          className={cn(props.inputClassName)}
          onChange={(event) => {
            handleChange(event.target.value);
          }}
        />
      )}
      {props.hint && (
        <small
          id={hintId}
          className="text-xs font-normal text-muted-foreground"
        >
          {props.hint}
        </small>
      )}
    </div>
  );
}

export function LoginFields(props: { defaultUsername?: string }) {
  const { common, signIn } = useMessages();
  const [typedUsername, setTypedUsername] = useState(
    props.defaultUsername ?? "",
  );
  const looksLikeEmail = typedUsername.includes("@");

  return (
    <>
      <Field
        label={common.username}
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="next"
        placeholder={common.usernamePlaceholder}
        defaultValue={props.defaultUsername}
        hint={looksLikeEmail ? signIn.emailHint : undefined}
        onValueChange={setTypedUsername}
      />
      <Field
        label={common.password}
        name="password"
        type="password"
        autoComplete="current-password"
        enterKeyHint="go"
        placeholder={common.passwordPlaceholder}
      />
    </>
  );
}
