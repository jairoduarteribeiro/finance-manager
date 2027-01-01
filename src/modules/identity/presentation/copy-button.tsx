"use client";

import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";

const COPIED_FEEDBACK_MS = 2_000;

export function CopyButton(props: {
  value: string;
  label?: string;
  size?: "default" | "sm";
}) {
  const { common } = useMessages();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => {
      setCopied(false);
    }, COPIED_FEEDBACK_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(props.value);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={props.size ?? "sm"}
      onClick={() => {
        void handleCopy();
      }}
    >
      {copied ? (
        <CheckIcon className="size-3.5" aria-hidden />
      ) : (
        <CopyIcon className="size-3.5" aria-hidden />
      )}
      {copied ? common.copied : (props.label ?? common.copy)}
    </Button>
  );
}

export function DownloadCodesButton(props: { codes: string[] }) {
  const { mfa } = useMessages();

  function handleDownload() {
    const content = mfa.codesFileHeader + props.codes.join("\n") + "\n";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "finance-manager-recovery-codes.txt";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
      <DownloadIcon className="size-3.5" aria-hidden />
      {mfa.downloadCodes}
    </Button>
  );
}
