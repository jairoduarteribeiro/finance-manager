"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";

const FEEDBACK_MS = 2_000;

type CopyStatus = "idle" | "copied" | "error";

function copyFeedback(
  status: CopyStatus,
  common: { copy: string; copied: string; copyFailed: string },
  label?: string,
) {
  if (status === "copied") {
    return {
      Icon: CheckIcon,
      text: common.copied,
      announcement: common.copied,
    };
  }
  if (status === "error") {
    return {
      Icon: AlertCircleIcon,
      text: common.copyFailed,
      announcement: common.copyFailed,
    };
  }
  return {
    Icon: CopyIcon,
    text: label ?? common.copy,
    announcement: "",
  };
}

export function CopyButton(props: {
  value: string;
  label?: string;
  size?: "default" | "sm";
}) {
  const { common } = useMessages();
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => {
      setStatus("idle");
    }, FEEDBACK_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [status]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(props.value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  const { Icon, text, announcement } = copyFeedback(
    status,
    common,
    props.label,
  );

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={props.size ?? "sm"}
        onClick={() => {
          void handleCopy();
        }}
      >
        <Icon className="size-3.5" aria-hidden />
        {text}
      </Button>
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </span>
    </>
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
