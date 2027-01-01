"use client";

import { LockIcon } from "lucide-react";
import { useId, useState } from "react";

import { Label } from "@/shared/presentation/ui/label";
import { Separator } from "@/shared/presentation/ui/separator";
import {
  evaluatePassword,
  MAX_PASSWORD,
  MIN_PASSWORD,
} from "../application/rules";
import { CheckRow } from "./check-row";
import { mergeDescribedBy, useFieldError } from "./form-error";
import { useMessages } from "./locale";
import { PasswordInput } from "./password-input";

function PasswordChecklist(props: {
  password: string;
  confirmation: string;
  id: string;
}) {
  const { passwordChange } = useMessages();
  const status = evaluatePassword(props.password, props.confirmation);

  return (
    <div
      id={props.id}
      className="grid gap-2.5 rounded-lg border border-border bg-secondary/40 p-3"
    >
      <div className="grid gap-1.5">
        <span className="text-xs font-semibold text-foreground">
          {passwordChange.requirementsTitle}
        </span>
        <ul className="m-0 grid list-none gap-1 p-0">
          <CheckRow
            met={status.hasMinLength}
            label={passwordChange.minLength(status.length, MIN_PASSWORD)}
          />
          <CheckRow
            met={status.withinMaxLength}
            tone={status.withinMaxLength ? "required" : "error"}
            label={passwordChange.maxLength(MAX_PASSWORD)}
          />
          <CheckRow met={status.matches} label={passwordChange.matches} />
        </ul>
      </div>
      <Separator />
      <div className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted-foreground">
          {passwordChange.optionalTipsTitle}
        </span>
        <ul className="m-0 grid list-none grid-cols-2 gap-1 p-0">
          <CheckRow
            met={status.hasUppercase}
            tone="optional"
            label={passwordChange.uppercase}
          />
          <CheckRow
            met={status.hasLowercase}
            tone="optional"
            label={passwordChange.lowercase}
          />
          <CheckRow
            met={status.hasDigit}
            tone="optional"
            label={passwordChange.digit}
          />
          <CheckRow
            met={status.hasSymbol}
            tone="optional"
            label={passwordChange.symbol}
          />
        </ul>
      </div>
    </div>
  );
}

export function PasswordChangeFields() {
  const { passwordChange } = useMessages();
  const replacementId = useId();
  const replacementHintId = `${replacementId}-hint`;
  const confirmationId = useId();
  const checklistId = useId();
  const replacementError = useFieldError("replacement");
  const confirmationError = useFieldError("confirmation");
  const [replacement, setReplacement] = useState("");
  const [confirmation, setConfirmation] = useState("");

  return (
    <>
      <div className="grid gap-1.5">
        <Label htmlFor={replacementId}>
          <LockIcon className="size-3.5 text-muted-foreground" aria-hidden />
          {passwordChange.replacement}
        </Label>
        <PasswordInput
          id={replacementId}
          name="replacement"
          required
          autoComplete="new-password"
          placeholder={passwordChange.replacementPlaceholder}
          value={replacement}
          onChange={(event) => {
            setReplacement(event.target.value);
          }}
          aria-invalid={replacementError.invalid || undefined}
          aria-describedby={mergeDescribedBy(
            replacementHintId,
            checklistId,
            replacementError.errorId,
          )}
        />
        <small
          id={replacementHintId}
          className="text-xs font-normal text-muted-foreground"
        >
          {passwordChange.replacementHint}
        </small>
      </div>
      <PasswordChecklist
        id={checklistId}
        password={replacement}
        confirmation={confirmation}
      />
      <div className="grid gap-1.5">
        <Label htmlFor={confirmationId}>
          <LockIcon className="size-3.5 text-muted-foreground" aria-hidden />
          {passwordChange.confirmation}
        </Label>
        <PasswordInput
          id={confirmationId}
          name="confirmation"
          required
          autoComplete="new-password"
          placeholder={passwordChange.confirmationPlaceholder}
          value={confirmation}
          onChange={(event) => {
            setConfirmation(event.target.value);
          }}
          aria-invalid={confirmationError.invalid || undefined}
          aria-describedby={mergeDescribedBy(
            checklistId,
            confirmationError.errorId,
          )}
        />
      </div>
    </>
  );
}
