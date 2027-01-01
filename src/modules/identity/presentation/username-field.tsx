"use client";

import { UserIcon } from "lucide-react";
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

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>
        <UserIcon className="size-3.5 text-muted-foreground" aria-hidden />
        {common.username}
      </Label>
      <Input
        id={id}
        name="username"
        required
        autoComplete="off"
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
          label={admin.usernameLengthRule(
            status.length,
            MIN_USERNAME,
            MAX_USERNAME,
          )}
        />
        <CheckRow met={status.lettersOnly} label={admin.usernameLettersRule} />
      </ul>
    </div>
  );
}
