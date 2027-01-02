"use client";

import { AlertCircleIcon, LogInIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";

import { useMessages } from "@/modules/identity/presentation/locale";
import { Panel } from "@/modules/identity/presentation/panel";
import { Alert, AlertDescription } from "@/shared/presentation/ui/alert";
import { Button } from "@/shared/presentation/ui/button";

export default function ErrorPage(props: {
  error?: Error & { digest?: string };
  reset?: () => void;
  retry?: () => void;
}) {
  const { common, shell } = useMessages();
  const handleRetry = props.reset ?? props.retry;
  const digest = props.error?.digest;

  return (
    <Panel title={shell.error} description={shell.errorDescription}>
      <Alert variant="destructive" role="alert">
        <AlertCircleIcon aria-hidden />
        <AlertDescription className="mt-0">
          <span>{shell.error}</span>
          {digest && (
            <span className="font-mono text-xs tabular-nums">
              {shell.errorReference(digest)}
            </span>
          )}
        </AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-2">
        {handleRetry && (
          <Button type="button" onClick={handleRetry}>
            <RefreshCwIcon aria-hidden />
            {shell.retry}
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link href="/">
            <LogInIcon aria-hidden />
            {common.backToSignIn}
          </Link>
        </Button>
      </div>
    </Panel>
  );
}
