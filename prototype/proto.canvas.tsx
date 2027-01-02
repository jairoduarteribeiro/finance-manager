import type { CanvasProps } from "@protohq/cli";
import { WalletIcon } from "lucide-react";

import { ThemePicker } from "../src/modules/identity/presentation/theme";
import "./proto.css";

export function Canvas({ children }: CanvasProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-card px-[clamp(1rem,5vw,4rem)] py-2.5">
        <span className="inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-tight text-foreground">
          <span
            aria-hidden="true"
            className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs"
          >
            <WalletIcon className="size-4" />
          </span>
          Finance Manager
        </span>
        <ThemePicker />
      </header>
      <main className="grid justify-items-center px-4 py-[clamp(2rem,7vw,5rem)]">
        {children}
      </main>
    </div>
  );
}
