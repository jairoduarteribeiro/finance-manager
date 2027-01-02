import type { ComponentProps } from "react";

import { cn } from "@/shared/presentation/lib/utils";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "flex min-w-0 flex-col gap-5 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

type CardHeadingTag = "h1" | "h2" | "h3";

export function CardTitle({
  as: Heading = "h2",
  className,
  ...props
}: ComponentProps<"h2"> & { as?: CardHeadingTag }) {
  const sizeClass =
    Heading === "h1" ? "text-2xl sm:text-[1.75rem]" : "text-xl sm:text-2xl";
  return (
    <Heading
      data-slot="card-title"
      className={cn(
        "m-0 leading-tight font-semibold tracking-tight text-balance",
        sizeClass,
        className,
      )}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("m-0 text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  );
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn("flex flex-wrap items-center gap-3", className)}
      {...props}
    />
  );
}
