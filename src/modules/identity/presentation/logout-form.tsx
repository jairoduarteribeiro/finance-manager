"use client";

import { Loader2Icon, LogOutIcon } from "lucide-react";
import { useFormStatus } from "react-dom";

import { cn } from "@/shared/presentation/lib/utils";
import { Button } from "@/shared/presentation/ui/button";
import { useMessages } from "./locale";
import { ConfirmSubmitButton } from "./confirm-dialog";
import { useRef } from "react";

function SubmitLogout(props: {
  variant?: "outline" | "ghost";
  size?: "default" | "sm";
  className?: string;
}) {
  const { common } = useMessages();
  const { pending } = useFormStatus();
  return (
    <Button
      variant={props.variant ?? "outline"}
      size={props.size ?? "default"}
      type="submit"
      disabled={pending}
      className={cn(props.className)}
    >
      {pending ? (
        <Loader2Icon
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden
        />
      ) : (
        <LogOutIcon aria-hidden />
      )}
      {pending ? common.signingOut : common.signOut}
    </Button>
  );
}

export function LogoutForm(props: {
  action: () => Promise<void>;
  variant?: "outline" | "ghost";
  size?: "default" | "sm";
  className?: string;
  confirm?: {
    title: string;
    description: string;
    label: string;
  };
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const { common } = useMessages();

  if (props.confirm) {
    return (
      <form ref={formRef} action={props.action} className="w-full">
        <ConfirmSubmitButton
          label={common.signOut}
          pendingLabel={common.signingOut}
          pending={false}
          destructive
          icon={<LogOutIcon aria-hidden />}
          className={cn("w-full", props.className)}
          confirmTitle={props.confirm.title}
          confirmDescription={props.confirm.description}
          confirmLabel={props.confirm.label}
          onConfirm={() => {
            formRef.current?.requestSubmit();
          }}
        />
      </form>
    );
  }

  return (
    <form
      action={props.action}
      className={props.className?.includes("w-full") ? "w-full" : undefined}
    >
      <SubmitLogout
        variant={props.variant}
        size={props.size}
        className={props.className}
      />
    </form>
  );
}
