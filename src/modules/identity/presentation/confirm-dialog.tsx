"use client";

import { Loader2Icon, ShieldAlertIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/presentation/ui/alert-dialog";
import { Button } from "@/shared/presentation/ui/button";
import { cn } from "@/shared/presentation/lib/utils";
import { useMessages } from "./locale";

export function ConfirmSubmitButton(props: {
  label: string;
  ariaLabel?: string;
  pendingLabel?: string;
  pending: boolean;
  size?: "default" | "sm";
  destructive?: boolean;
  icon?: ReactNode;
  className?: string;
  confirmTitle: string;
  confirmDescription: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const { common } = useMessages();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size={props.size ?? "default"}
          aria-label={props.ariaLabel}
          disabled={props.pending}
          className={cn(
            props.destructive &&
              "border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive",
            props.className,
          )}
        >
          {props.pending ? (
            <Loader2Icon
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          ) : (
            props.icon
          )}
          {props.pending ? (props.pendingLabel ?? common.pending) : props.label}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-start gap-2">
            <ShieldAlertIcon
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden
            />
            <span className="min-w-0 break-words">{props.confirmTitle}</span>
          </AlertDialogTitle>
          <AlertDialogDescription>
            {props.confirmDescription}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              setOpen(false);
              props.onConfirm();
            }}
          >
            {props.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
