import type { Metadata } from "next";
import Link from "next/link";
import { ThemePicker } from "@/modules/identity/presentation/theme";
import { LocaleProvider } from "@/modules/identity/presentation/locale";
import {
  defaultLocale,
  getMessages,
} from "@/modules/identity/presentation/messages";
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
      <body>
        <LocaleProvider locale={defaultLocale}>
          <a className="skip" href="#content">
            {shell.skipToContent}
          </a>
          <header className="site-header">
            <Link className="brand" href="/">
              <span aria-hidden="true">F</span> Finance Manager
            </Link>
            <ThemePicker />
          </header>
          <main id="content" tabIndex={-1} className="main">
            {children}
          </main>
        </LocaleProvider>
      </body>
    </html>
  );
}
