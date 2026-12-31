"use client";

import { useState } from "react";

import { useMessages } from "./locale";

const choices = ["system", "light", "dark"] as const;
type Theme = (typeof choices)[number];

function current(): Theme {
  if (typeof document === "undefined") return "system";
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

export function ThemePicker() {
  const { shell } = useMessages();
  const [selected, setSelected] = useState<Theme>(current);
  return (
    <label className="theme">
      <span>{shell.themeLabel}</span>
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
        <option value="system">{shell.system}</option>
        <option value="light">{shell.light}</option>
        <option value="dark">{shell.dark}</option>
      </select>
    </label>
  );
}
