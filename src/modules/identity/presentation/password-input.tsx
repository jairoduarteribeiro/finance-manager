"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { cn } from "@/shared/presentation/lib/utils";
import { Button } from "@/shared/presentation/ui/button";
import { Input } from "@/shared/presentation/ui/input";
import { useMessages } from "./locale";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type"> & {
  fieldLabel?: string;
};

export function PasswordInput({
  className,
  fieldLabel,
  ...props
}: PasswordInputProps) {
  const { common } = useMessages();
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const hide = () => {
      setVisible(false);
    };
    form.addEventListener("reset", hide);
    form.addEventListener("submit", hide);
    return () => {
      form.removeEventListener("reset", hide);
      form.removeEventListener("submit", hide);
    };
  }, []);

  const toggleLabel = fieldLabel
    ? common.showNamedPassword(fieldLabel)
    : common.showPassword;

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        {...props}
        type={visible ? "text" : "password"}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="none"
        className={cn("pr-13", className)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-0 size-11 -translate-y-1/2 text-muted-foreground hover:text-foreground pointer-fine:size-9"
        onClick={() => {
          setVisible((current) => !current);
        }}
        aria-label={toggleLabel}
        aria-pressed={visible}
      >
        {visible ? (
          <EyeOffIcon className="size-4" aria-hidden />
        ) : (
          <EyeIcon className="size-4" aria-hidden />
        )}
      </Button>
    </div>
  );
}
