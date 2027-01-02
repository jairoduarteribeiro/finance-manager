"use client";

import { CheckCircle2Icon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";

function stripQueryParam(param: string) {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(param)) return;
    url.searchParams.delete(param);
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(window.history.state, "", next);
  } catch {
    /* Non-browser environment or restricted history. */
  }
}

function focusPrimaryHeading() {
  const heading = document.querySelector<HTMLElement>("main h1");
  if (!heading) {
    document.getElementById("content")?.focus();
    return;
  }
  if (!heading.hasAttribute("tabindex")) {
    heading.setAttribute("tabindex", "-1");
  }
  heading.focus();
}

export function DismissibleSuccessAlert(props: {
  message: string;
  clearParam?: string;
}) {
  const { common } = useMessages();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (props.clearParam) {
      stripQueryParam(props.clearParam);
    }
  }, [props.clearParam]);

  if (dismissed) return null;

  return (
    <Alert variant="success" role="status" className="items-center">
      <CheckCircle2Icon aria-hidden />
      <AlertDescription className="mt-0 flex-1 font-medium">
        {props.message}
      </AlertDescription>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="text-success hover:bg-success/10 hover:text-success"
        aria-label={common.dismiss}
        onClick={() => {
          setDismissed(true);
          if (props.clearParam) {
            stripQueryParam(props.clearParam);
          }
          focusPrimaryHeading();
        }}
      >
        <XIcon className="size-4" aria-hidden />
      </Button>
    </Alert>
  );
}
