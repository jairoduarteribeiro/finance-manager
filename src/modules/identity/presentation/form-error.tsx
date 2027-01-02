"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { FormErrorCode } from "./messages";

const FIELD_ERRORS: Partial<Record<FormErrorCode, string>> = {
  invalidName: "name",
  invalidUsername: "username",
  invalidEmail: "email",
  invalidCurrentPassword: "password",
  mfaSetupFailed: "password",
  invalidPasswordLength: "replacement",
  passwordUnchanged: "replacement",
  compromisedPassword: "replacement",
  passwordsDoNotMatch: "confirmation",
  mfaCodeMustHaveSixDigits: "code",
  invalidMfaCode: "code",
  mfaCodeRequired: "code",
};

const GROUP_ERROR_FIELDS: Partial<Record<FormErrorCode, readonly string[]>> = {
  signInFailed: ["username", "password"],
  recoveryFailed: ["username", "password", "code"],
  duplicateAccount: ["username", "email"],
};

type FormErrorContextValue = {
  error?: FormErrorCode;
  errorId?: string;
  values?: Record<string, string>;
  onFieldChange?: () => void;
};

const FormErrorContext = createContext<FormErrorContextValue>({});

export function FormErrorProvider(props: {
  error?: FormErrorCode;
  errorId?: string;
  values?: Record<string, string>;
  onFieldChange?: () => void;
  children: ReactNode;
}) {
  return (
    <FormErrorContext.Provider
      value={{
        error: props.error,
        errorId: props.errorId,
        values: props.values,
        onFieldChange: props.onFieldChange,
      }}
    >
      {props.children}
    </FormErrorContext.Provider>
  );
}

export function useFormContextState() {
  return useContext(FormErrorContext);
}

export function useFieldError(fieldName: string): {
  invalid: boolean;
  errorId?: string;
} {
  const context = useContext(FormErrorContext);
  if (!context.error) return { invalid: false };
  if (FIELD_ERRORS[context.error] === fieldName) {
    return { invalid: true, errorId: context.errorId };
  }
  const group = GROUP_ERROR_FIELDS[context.error];
  if (group?.includes(fieldName)) {
    return { invalid: false, errorId: context.errorId };
  }
  return { invalid: false };
}

export function mergeDescribedBy(
  ...ids: (string | undefined)[]
): string | undefined {
  const merged = ids.filter((id): id is string => Boolean(id)).join(" ");
  return merged.length > 0 ? merged : undefined;
}
