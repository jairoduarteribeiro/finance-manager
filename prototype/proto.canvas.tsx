import type { CanvasProps } from "@protohq/cli";
import { ThemePicker } from "../src/modules/identity/presentation/theme";
import "../src/app/globals.css";

export function Canvas({ children }: CanvasProps) {
  return (
    <>
      <header className="site-header">
        <span className="brand">
          <span>F</span> Finance Manager
        </span>
        <ThemePicker />
      </header>
      <main className="main">{children}</main>
    </>
  );
}
