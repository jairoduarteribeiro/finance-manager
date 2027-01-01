"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/presentation/ui/select";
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
    <div className="flex items-center gap-2 text-sm">
      <span
        aria-hidden="true"
        className="hidden sm:inline sm:text-muted-foreground"
      >
        {shell.themeLabel}
      </span>
      <Select
        value={selected}
        onValueChange={(value) => {
          const theme = choices.find((item) => item === value) ?? "system";
          applyTheme(theme);
        }}
      >
        <SelectTrigger aria-label={shell.themeLabel}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value="system">
            <span className="flex items-center gap-2">
              <MonitorIcon className="size-3.5" aria-hidden />
              {shell.system}
            </span>
          </SelectItem>
          <SelectItem value="light">
            <span className="flex items-center gap-2">
              <SunIcon className="size-3.5" aria-hidden />
              {shell.light}
            </span>
          </SelectItem>
          <SelectItem value="dark">
            <span className="flex items-center gap-2">
              <MoonIcon className="size-3.5" aria-hidden />
              {shell.dark}
            </span>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
