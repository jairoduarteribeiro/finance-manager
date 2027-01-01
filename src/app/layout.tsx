import type { Metadata } from "next";
import Link from "next/link";
import { WalletIcon } from "lucide-react";

import { LocaleProvider } from "@/modules/identity/presentation/locale";
import {
  defaultLocale,
  getMessages,
} from "@/modules/identity/presentation/messages";
import { ThemePicker } from "@/modules/identity/presentation/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finance Manager",
  description: getMessages(defaultLocale).shell.description,
  robots: { index: false, follow: false },
};

const initialTheme =
  'try{const t=localStorage.getItem("finance-theme");if(["light","dark","system"].includes(t))document.documentElement.dataset.theme=t}catch{}';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { shell } = getMessages(defaultLocale);
  return (
    <html lang={defaultLocale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialTheme }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <LocaleProvider locale={defaultLocale}>
          <a className="skip" href="#content">
            {shell.skipToContent}
          </a>
          <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-card px-[clamp(1rem,5vw,4rem)] py-2.5">
            <Link
              className="inline-flex min-h-11 items-center gap-2.5 font-semibold tracking-tight text-foreground no-underline"
              href="/access"
              prefetch={false}
            >
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs"
              >
                <WalletIcon className="size-4" />
              </span>
              <span>Finance Manager</span>
            </Link>
            <ThemePicker />
          </header>
          <main
            id="content"
            tabIndex={-1}
            className="grid justify-items-center px-4 py-[clamp(2rem,7vw,5rem)]"
          >
            {children}
          </main>
        </LocaleProvider>
      </body>
    </html>
  );
}
