"use client";

import { useState } from "react";

const choices = ["system", "light", "dark"] as const;
type Theme = (typeof choices)[number];

function current(): Theme {
  if (typeof document === "undefined") return "system";
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

export function ThemePicker() {
  const [selected, setSelected] = useState<Theme>(current);
  return (
    <label className="theme">
      <span>Tema</span>
      <select
        value={selected}
        suppressHydrationWarning
        onChange={(event) => {
          const theme =
            choices.find((item) => item === event.target.value) ?? "system";
          setSelected(theme);
          document.documentElement.dataset.theme = theme;
          try {
            localStorage.setItem("finance-theme", theme);
          } catch {
            /* The preference still applies in this tab. */
          }
        }}
      >
        <option value="system">Sistema</option>
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
      </select>
    </label>
  );
}
