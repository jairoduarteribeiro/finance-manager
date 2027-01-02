"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { ShieldCheckIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/shared/presentation/ui/input-otp";
import { Label } from "@/shared/presentation/ui/label";
import { normalizeTotpCode } from "../application/rules";
import {
  mergeDescribedBy,
  useFieldError,
  useFormContextState,
} from "./form-error";
import { useMessages } from "./locale";

const OTP_LENGTH = 6;
const FIRST_SLOT = 0;
const SECOND_SLOT = 1;
const THIRD_SLOT = 2;
const FOURTH_SLOT = 3;
const FIFTH_SLOT = 4;
const SIXTH_SLOT = 5;

function sanitizeCode(raw: string) {
  return normalizeTotpCode(raw).replace(/\D/g, "").slice(0, OTP_LENGTH);
}

export function OtpField(props: {
  autoFocus?: boolean;
  disabled?: boolean;
  resetSignal?: number;
  onChange?: (value: string) => void;
}) {
  const { mfa } = useMessages();
  const id = useId();
  const hintId = `${id}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const codeError = useFieldError("code");
  const { onFieldChange } = useFormContextState();
  const [value, setValue] = useState("");
  const lastResetRef = useRef(props.resetSignal ?? 0);

  useEffect(() => {
    if (
      props.resetSignal === undefined ||
      props.resetSignal === lastResetRef.current
    ) {
      return;
    }
    lastResetRef.current = props.resetSignal;
    setValue("");
    inputRef.current?.focus();
  }, [props.resetSignal]);

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        <ShieldCheckIcon className="size-4 text-muted-foreground" aria-hidden />
        {mfa.code}
      </Label>
      <InputOTP
        ref={inputRef}
        id={id}
        name="code"
        maxLength={OTP_LENGTH}
        pattern={REGEXP_ONLY_DIGITS}
        value={value}
        disabled={props.disabled}
        autoFocus={props.autoFocus}
        onChange={(next) => {
          const clean = sanitizeCode(next);
          setValue(clean);
          onFieldChange?.();
          props.onChange?.(clean);
        }}
        pasteTransformer={sanitizeCode}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-invalid={codeError.invalid || undefined}
        aria-describedby={mergeDescribedBy(hintId, codeError.errorId)}
        required
      >
        <InputOTPGroup>
          <InputOTPSlot index={FIRST_SLOT} />
          <InputOTPSlot index={SECOND_SLOT} />
          <InputOTPSlot index={THIRD_SLOT} />
        </InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>
          <InputOTPSlot index={FOURTH_SLOT} />
          <InputOTPSlot index={FIFTH_SLOT} />
          <InputOTPSlot index={SIXTH_SLOT} />
        </InputOTPGroup>
      </InputOTP>
      <small id={hintId} className="text-xs font-normal text-muted-foreground">
        {mfa.codeHint}
      </small>
    </div>
  );
}
