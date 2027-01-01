"use client";

import { KeyRoundIcon } from "lucide-react";
import { useId, useState } from "react";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/shared/presentation/ui/input-otp";
import { Label } from "@/shared/presentation/ui/label";
import { normalizeTotpCode } from "../application/rules";
import { mergeDescribedBy, useFieldError } from "./form-error";
import { useMessages } from "./locale";

const OTP_LENGTH = 6;
const FIRST_SLOT = 0;
const SECOND_SLOT = 1;
const THIRD_SLOT = 2;
const FOURTH_SLOT = 3;
const FIFTH_SLOT = 4;
const SIXTH_SLOT = 5;

export function OtpField() {
  const { mfa } = useMessages();
  const id = useId();
  const hintId = `${id}-hint`;
  const codeError = useFieldError("code");
  const [value, setValue] = useState("");

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        <KeyRoundIcon className="size-4 text-muted-foreground" aria-hidden />
        {mfa.code}
      </Label>
      <InputOTP
        id={id}
        name="code"
        maxLength={OTP_LENGTH}
        value={value}
        onChange={(next) => {
          setValue(
            normalizeTotpCode(next).replace(/\D/g, "").slice(0, OTP_LENGTH),
          );
        }}
        pasteTransformer={(pasted) =>
          normalizeTotpCode(pasted).replace(/\D/g, "").slice(0, OTP_LENGTH)
        }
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
