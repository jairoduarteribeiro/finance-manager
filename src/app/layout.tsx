import type { Metadata } from "next";

import { BrandLink } from "@/modules/identity/presentation/brand-link";
import { LocaleProvider } from "@/modules/identity/presentation/locale";
import {
  defaultLocale,
  getMessages,
} from "@/modules/identity/presentation/messages";
import { ThemePicker } from "@/modules/identity/presentation/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Finance Manager",
    template: "%s — Finance Manager",
  },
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
      <body className="flex min-h-screen flex-col bg-background text-foreground antialiased">
        <LocaleProvider locale={defaultLocale}>
          <a className="skip" href="#content">
            {shell.skipToContent}
          </a>
          <header className="border-b border-border bg-card">
            <div className="mx-auto flex w-full max-w-[65rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6">
              <BrandLink />
              <ThemePicker />
            </div>
          </header>
          <main
            id="content"
            tabIndex={-1}
            className="mx-auto flex w-full max-w-[65rem] flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-8"
          >
            {children}
          </main>
        </LocaleProvider>
      </body>
    </html>
  );
}
