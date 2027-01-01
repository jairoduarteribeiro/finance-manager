"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { FormErrorCode } from "./messages";

const FIELD_ERRORS: Partial<Record<FormErrorCode, string>> = {
  invalidName: "name",
  invalidUsername: "username",
  invalidEmail: "email",
  invalidCurrentPassword: "password",
  invalidPasswordLength: "replacement",
  passwordUnchanged: "replacement",
  compromisedPassword: "replacement",
  passwordsDoNotMatch: "confirmation",
  mfaCodeMustHaveSixDigits: "code",
  invalidMfaCode: "code",
  mfaCodeRequired: "code",
};

type FormErrorContextValue = {
  error?: FormErrorCode;
  errorId?: string;
};

const FormErrorContext = createContext<FormErrorContextValue>({});

export function FormErrorProvider(props: {
  error?: FormErrorCode;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <FormErrorContext.Provider
      value={{ error: props.error, errorId: props.errorId }}
    >
      {props.children}
    </FormErrorContext.Provider>
  );
}

export function useFieldError(fieldName: string): {
  invalid: boolean;
  errorId?: string;
} {
  const context = useContext(FormErrorContext);
  if (!context.error || FIELD_ERRORS[context.error] !== fieldName) {
    return { invalid: false };
  }
  return { invalid: true, errorId: context.errorId };
}

export function mergeDescribedBy(
  ...ids: (string | undefined)[]
): string | undefined {
  const merged = ids.filter((id): id is string => Boolean(id)).join(" ");
  return merged.length > 0 ? merged : undefined;
}
