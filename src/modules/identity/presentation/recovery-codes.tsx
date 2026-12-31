"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import type { FormState } from "./components";
import { useMessages } from "./locale";
import { isFormErrorCode, type FormErrorCode } from "./messages";

export function parseCodesResponse(
  data: unknown,
  fallback: FormErrorCode,
): FormState {
  if (!data || typeof data !== "object") return { error: fallback };
  if ("codes" in data && Array.isArray(data.codes)) {
    return {
      codes: data.codes.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }
  if ("error" in data && isFormErrorCode(data.error))
    return { error: data.error };
  return { error: fallback };
}

export function RecoveryCodesNotice(props: {
  codes: string[];
  accountLink?: ReactNode;
}) {
  const { mfa } = useMessages();
  return (
    <div className="notice" role="status">
      <strong>{mfa.recoveryCodes}</strong>
      <p>{mfa.recoveryCodesInstructions}</p>
      <ul className="code-list">
        {props.codes.map((code) => (
          <li key={code}>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      {props.accountLink}
    </div>
  );
}

export function IssueRecoveryCodes(props: {
  url: string;
  label: string;
  description?: string;
  accountLink?: ReactNode;
  reverifyHref?: string;
  secondary?: boolean;
}) {
  const { admin, errors, mfa } = useMessages();
  const [state, submit, pending] = useActionState(
    async (): Promise<FormState> => {
      try {
        const response = await fetch(props.url, { method: "POST" });
        const data: unknown = await response.json();
        return parseCodesResponse(data, "recoveryCodesFailed");
      } catch {
        return { error: "connectionFailed" };
      }
    },
    {},
  );

  if (state.codes) {
    return (
      <RecoveryCodesNotice
        codes={state.codes}
        accountLink={props.accountLink}
      />
    );
  }

  return (
    <form action={submit} className="identity-form">
      {props.description && <p className="description">{props.description}</p>}
      {state.error && (
        <p role="alert" className="form-error">
          {errors[state.error]}
          {state.error === "secondFactorRequired" && props.reverifyHref && (
            <>
              {" "}
              <Link className="text-link" href={props.reverifyHref}>
                {admin.verify}
              </Link>
            </>
          )}
        </p>
      )}
      <button
        className={props.secondary ? "button secondary" : "button"}
        disabled={pending}
      >
        {pending ? mfa.generatingRecoveryCodes : props.label}
      </button>
    </form>
  );
}
