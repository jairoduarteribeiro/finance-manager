"use client";

import { useSyncExternalStore } from "react";

import { useMessages } from "./locale";

const choices = ["system", "light", "dark"] as const;
type Theme = (typeof choices)[number];

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): Theme {
  return "system";
}

function getSnapshot(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  for (const listener of listeners) listener();
  try {
    localStorage.setItem("finance-theme", theme);
  } catch {
    /* The preference still applies in this tab. */
  }
}

export function ThemePicker() {
  const { shell } = useMessages();
  const selected = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  return (
    <label className="theme">
      <span>{shell.themeLabel}</span>
      <select
        value={selected}
        onChange={(event) => {
          const theme =
            choices.find((item) => item === event.target.value) ?? "system";
          applyTheme(theme);
        }}
      >
        <option value="system">{shell.system}</option>
        <option value="light">{shell.light}</option>
        <option value="dark">{shell.dark}</option>
      </select>
    </label>
  );
}
