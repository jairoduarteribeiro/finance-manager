import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/shared/presentation/lib/utils";

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-notice-border bg-notice text-foreground",
        destructive:
          "border-destructive/40 bg-destructive/10 text-destructive [&>svg]:text-destructive",
        success:
          "border-success-border bg-success-surface text-success [&>svg]:text-success",
        warning:
          "border-warning-border bg-warning-surface text-warning [&>svg]:text-warning",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export function Alert({
  className,
  variant,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function AlertTitle({ className, ...props }: ComponentProps<"strong">) {
  return (
    <strong
      data-slot="alert-title"
      className={cn("block leading-snug font-semibold", className)}
      {...props}
    />
  );
}

export function AlertHeading({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      data-slot="alert-heading"
      className={cn("m-0 text-sm leading-snug font-semibold", className)}
      {...props}
    />
  );
}

export function AlertDescription({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("mt-1 grid gap-2 text-sm leading-relaxed", className)}
      {...props}
    />
  );
}
