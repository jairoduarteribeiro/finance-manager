"use client";

import { CheckCircle2Icon, XIcon } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";

export function DismissibleSuccessAlert(props: { message: string }) {
  const { common } = useMessages();
  const [dismissed, setDismissed] = useState(false);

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
          document.getElementById("content")?.focus();
        }}
      >
        <XIcon className="size-4" aria-hidden />
      </Button>
    </Alert>
  );
}
