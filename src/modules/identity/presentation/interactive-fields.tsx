"use client";

import { useId, useState } from "react";

import { Label } from "@/shared/presentation/ui/label";
import {
  evaluatePassword,
  MAX_PASSWORD,
  MIN_PASSWORD,
} from "../application/rules";
import { CheckRow } from "./check-row";
import {
  mergeDescribedBy,
  useFieldError,
  useFormContextState,
} from "./form-error";
import { useMessages } from "./locale";
import { PasswordInput } from "./password-input";

const MAX_WARNING_BUFFER = 16;

function buildLiveAnnouncement(
  status: ReturnType<typeof evaluatePassword>,
  confirmation: string,
) {
  return { status, confirmation };
}

function PasswordInputGroup(props: {
  name: string;
  label: string;
  placeholder: string;
  autoComplete: string;
  value: string;
  hint?: string;
  onChange: (value: string) => void;
  children?: React.ReactNode;
}) {
  const id = useId();
  const hintId = props.hint ? `${id}-hint` : undefined;
  const fieldError = useFieldError(props.name);
  const { onFieldChange } = useFormContextState();

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{props.label}</Label>
      <PasswordInput
        id={id}
        name={props.name}
        fieldLabel={props.label}
        required
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        value={props.value}
        onChange={(event) => {
          props.onChange(event.target.value);
          onFieldChange?.();
        }}
        aria-invalid={fieldError.invalid || undefined}
        aria-describedby={mergeDescribedBy(hintId, fieldError.errorId)}
      />
      {props.hint && (
        <small
          id={hintId}
          className="text-xs font-normal text-muted-foreground"
        >
          {props.hint}
        </small>
      )}
      {props.children}
    </div>
  );
}

function LengthStatusList(props: {
  status: ReturnType<typeof evaluatePassword>;
}) {
  const { passwordChange } = useMessages();
  const showMaxRow = props.status.length > MAX_PASSWORD - MAX_WARNING_BUFFER;
  const maxLabel = props.status.withinMaxLength
    ? passwordChange.maxLengthNear(props.status.length, MAX_PASSWORD)
    : passwordChange.maxLengthExceeded(props.status.length, MAX_PASSWORD);

  return (
    <ul className="m-0 grid list-none gap-1 p-0">
      <CheckRow
        met={props.status.hasMinLength}
        label={passwordChange.minLength(props.status.length, MIN_PASSWORD)}
      />
      {showMaxRow && (
        <CheckRow
          met={props.status.withinMaxLength}
          tone={props.status.withinMaxLength ? "required" : "error"}
          label={maxLabel}
        />
      )}
    </ul>
  );
}

function passwordLiveText(
  status: ReturnType<typeof evaluatePassword>,
  confirmation: string,
  copy: ReturnType<typeof useMessages>["passwordChange"],
) {
  const parts: string[] = [];
  if (!status.withinMaxLength) {
    parts.push(copy.maxLengthExceeded(status.length, MAX_PASSWORD));
  } else if (status.hasMinLength) {
    parts.push(copy.minLength(MIN_PASSWORD, MIN_PASSWORD));
  }
  if (confirmation.length > 0) {
    parts.push(status.matches ? copy.matches : copy.mismatch);
  }
  return parts.join(". ");
}

export function PasswordChangeFields(props: {
  includeCurrentPassword?: boolean;
}) {
  const { common, passwordChange } = useMessages();
  const [currentPassword, setCurrentPassword] = useState("");
  const [replacement, setReplacement] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const { status } = buildLiveAnnouncement(
    evaluatePassword(replacement, confirmation),
    confirmation,
  );
  const hasMismatch = confirmation.length > 0 && !status.matches;

  return (
    <>
      {props.includeCurrentPassword && (
        <PasswordInputGroup
          name="password"
          label={common.currentPassword}
          autoComplete="current-password"
          placeholder={common.currentPasswordPlaceholder}
          value={currentPassword}
          onChange={setCurrentPassword}
        />
      )}
      <PasswordInputGroup
        name="replacement"
        label={passwordChange.replacement}
        autoComplete="new-password"
        placeholder={passwordChange.replacementPlaceholder}
        hint={passwordChange.replacementHint}
        value={replacement}
        onChange={setReplacement}
      >
        <LengthStatusList status={status} />
      </PasswordInputGroup>
      <PasswordInputGroup
        name="confirmation"
        label={passwordChange.confirmation}
        autoComplete="new-password"
        placeholder={passwordChange.confirmationPlaceholder}
        value={confirmation}
        onChange={setConfirmation}
      >
        {confirmation.length > 0 && (
          <ul className="m-0 grid list-none gap-1 p-0">
            <CheckRow
              met={status.matches}
              tone={hasMismatch ? "error" : "required"}
              label={
                hasMismatch ? passwordChange.mismatch : passwordChange.matches
              }
            />
          </ul>
        )}
      </PasswordInputGroup>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {passwordLiveText(status, confirmation, passwordChange)}
      </span>
    </>
  );
}
