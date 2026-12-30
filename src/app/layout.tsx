import type { Metadata } from "next";
import Link from "next/link";
import { ThemePicker } from "@/modules/identity/presentation/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finance Manager",
  description: "Área financeira compartilhada.",
  robots: { index: false, follow: false },
};

const initialTheme =
  'try{const t=localStorage.getItem("finance-theme");if(["light","dark","system"].includes(t))document.documentElement.dataset.theme=t}catch{}';

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialTheme }} />
      </head>
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        <header className="site-header">
          <Link className="brand" href="/">
            <span aria-hidden="true">F</span> Finance Manager
          </Link>
          <ThemePicker />
        </header>
        <main id="conteudo" tabIndex={-1} className="main">
          {children}
        </main>
      </body>
    </html>
  );
}
