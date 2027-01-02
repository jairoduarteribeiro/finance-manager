"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  PrinterIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";

const FEEDBACK_OK_MS = 2_000;
const FEEDBACK_ERROR_MS = 5_000;
const REVOKE_DELAY_MS = 1_000;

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
  contextLabel?: string;
  size?: "default" | "sm";
  variant?: "default" | "outline";
}) {
  const { common } = useMessages();
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const delay = status === "error" ? FEEDBACK_ERROR_MS : FEEDBACK_OK_MS;
    const timer = window.setTimeout(() => {
      setStatus("idle");
    }, delay);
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
  const ariaLabel =
    props.contextLabel && status === "idle"
      ? `${text}: ${props.contextLabel}`
      : undefined;

  return (
    <>
      <Button
        type="button"
        variant={props.variant ?? "outline"}
        size={props.size ?? "sm"}
        className="min-w-[6.5rem]"
        aria-label={ariaLabel}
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

export function DownloadCodesButton(props: {
  codes: string[];
  variant?: "default" | "outline";
  onComplete?: () => void;
}) {
  const { mfa } = useMessages();
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!downloaded) return;
    const timer = window.setTimeout(() => {
      setDownloaded(false);
    }, FEEDBACK_OK_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [downloaded]);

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
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, REVOKE_DELAY_MS);
    setDownloaded(true);
    props.onComplete?.();
  }

  const Icon = downloaded ? CheckIcon : DownloadIcon;
  const label = downloaded ? mfa.downloaded : mfa.downloadCodes;

  return (
    <>
      <Button
        type="button"
        variant={props.variant ?? "outline"}
        size="sm"
        className="min-w-[7rem]"
        onClick={handleDownload}
      >
        <Icon className="size-3.5" aria-hidden />
        {label}
      </Button>
      <span aria-live="polite" aria-atomic="true" className="sr-only">
        {downloaded ? mfa.downloaded : ""}
      </span>
    </>
  );
}

export function PrintCodesButton(props: { onComplete?: () => void }) {
  const { mfa } = useMessages();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        props.onComplete?.();
        window.print();
      }}
    >
      <PrinterIcon className="size-3.5" aria-hidden />
      {mfa.printCodes}
    </Button>
  );
}
