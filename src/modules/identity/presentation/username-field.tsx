"use client";

import { useId, useState } from "react";

import { Input } from "@/shared/presentation/ui/input";
import { Label } from "@/shared/presentation/ui/label";
import {
  evaluateUsername,
  MAX_USERNAME,
  MIN_USERNAME,
} from "../application/rules";
import { CheckRow } from "./check-row";
import { mergeDescribedBy, useFieldError } from "./form-error";
import { useMessages } from "./locale";

export function UsernameChecklistField(props: { initialValue?: string }) {
  const { admin, common } = useMessages();
  const id = useId();
  const hintId = `${id}-hint`;
  const usernameError = useFieldError("username");
  const [value, setValue] = useState(props.initialValue ?? "");
  const status = evaluateUsername(value);
  const trimmed = value.trim();
  const hasInput = trimmed.length > 0;
  const hasUppercase = /[A-Z]/.test(trimmed);
  const lengthError = status.length > MAX_USERNAME;
  const lettersError = hasInput && !status.lettersOnly;

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{common.username}</Label>
      <Input
        id={id}
        name="username"
        required
        maxLength={MAX_USERNAME}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={common.usernamePlaceholder}
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
        }}
        aria-invalid={usernameError.invalid || undefined}
        aria-describedby={mergeDescribedBy(hintId, usernameError.errorId)}
      />
      <ul
        id={hintId}
        className="m-0 grid list-none gap-1 rounded-md bg-secondary/40 px-3 py-2"
      >
        <CheckRow
          met={status.hasValidLength}
          tone={lengthError ? "error" : "required"}
          label={admin.usernameLengthRule(
            status.length,
            MIN_USERNAME,
            MAX_USERNAME,
          )}
        />
        <CheckRow
          met={status.lettersOnly}
          tone={lettersError ? "error" : "required"}
          label={admin.usernameLettersRule}
        />
      </ul>
      {hasUppercase && (
        <small className="text-xs text-muted-foreground">
          {admin.usernameLowercasePreview(status.normalized)}
        </small>
      )}
    </div>
  );
}
