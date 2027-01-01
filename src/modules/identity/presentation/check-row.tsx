"use client";

import { CheckCircle2Icon, CircleIcon, XCircleIcon } from "lucide-react";

import { cn } from "@/shared/presentation/lib/utils";
import { useMessages } from "./locale";

type CheckTone = "required" | "optional" | "error";

type ChecklistLabels = {
  met: string;
  pending: string;
  unmet: string;
  optionalMet: string;
  optional: string;
};

function getCheckStyle(met: boolean, tone: CheckTone, labels: ChecklistLabels) {
  if (met) {
    return {
      Icon: CheckCircle2Icon,
      colorClass:
        tone === "optional" ? "text-accent-foreground" : "text-success",
      prefix: tone === "optional" ? labels.optionalMet : labels.met,
    };
  }
  if (tone === "error") {
    return {
      Icon: XCircleIcon,
      colorClass: "text-destructive",
      prefix: labels.unmet,
    };
  }
  return {
    Icon: CircleIcon,
    colorClass: "text-muted-foreground",
    prefix: tone === "optional" ? labels.optional : labels.pending,
  };
}

export function CheckRow(props: {
  met: boolean;
  label: string;
  tone?: CheckTone;
}) {
  const { passwordChange } = useMessages();
  const { Icon, colorClass, prefix } = getCheckStyle(
    props.met,
    props.tone ?? "required",
    passwordChange.checklist,
  );

  return (
    <li className={cn("flex items-center gap-2 text-xs", colorClass)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="sr-only">{prefix} </span>
      <span>{props.label}</span>
    </li>
  );
}
