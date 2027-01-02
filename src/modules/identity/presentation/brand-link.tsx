"use client";

import { WalletIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const STATIC_BRAND_PATHS = new Set<string>([
  "/",
  "/admin",
  "/financial-workspace",
  "/change-password",
  "/setup-mfa",
]);

function BrandMark() {
  return (
    <>
      <span
        aria-hidden="true"
        className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs"
      >
        <WalletIcon className="size-4" />
      </span>
      <span>Finance Manager</span>
    </>
  );
}

export function BrandLink() {
  const pathname = usePathname();
  if (STATIC_BRAND_PATHS.has(pathname)) {
    return (
      <span
        aria-current={
          pathname === "/" ||
          pathname === "/admin" ||
          pathname === "/financial-workspace"
            ? "page"
            : undefined
        }
        className="inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-tight text-foreground"
      >
        <BrandMark />
      </span>
    );
  }

  return (
    <Link
      className="-mx-2 inline-flex min-h-11 items-center gap-2.5 rounded-md px-2 font-semibold tracking-tight text-foreground no-underline transition-colors hover:bg-secondary active:bg-secondary/80"
      href="/access"
      prefetch={false}
    >
      <BrandMark />
    </Link>
  );
}
