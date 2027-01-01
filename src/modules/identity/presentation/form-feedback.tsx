"use client";

import { AlertCircleIcon } from "lucide-react";
import Link from "next/link";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/presentation/ui/alert";
import { CopyButton } from "./copy-button";
import { useMessages } from "./locale";
import type { FormErrorCode } from "./messages";

export function FormErrorAlert(props: {
  error: FormErrorCode;
  reverifyHref?: string;
}) {
  const { admin, errors } = useMessages();
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircleIcon aria-hidden />
      <AlertDescription className="mt-0">
        <span>
          {errors[props.error]}
          {props.error === "secondFactorRequired" && props.reverifyHref && (
            <>
              {" "}
              <Link
                className="underline underline-offset-4"
                href={props.reverifyHref}
              >
                {admin.verify}
              </Link>
            </>
          )}
        </span>
      </AlertDescription>
    </Alert>
  );
}

export function TemporaryPasswordNotice(props: { password: string }) {
  const { common } = useMessages();
  return (
    <Alert role="status">
      <AlertDescription className="mt-0 w-full">
        <AlertTitle>{common.temporaryPassword}</AlertTitle>
        <p className="m-0 text-muted-foreground">
          {common.temporaryPasswordInstructions}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2">
          <code className="secret text-sm font-semibold">{props.password}</code>
          <CopyButton value={props.password} />
        </div>
      </AlertDescription>
    </Alert>
  );
}
