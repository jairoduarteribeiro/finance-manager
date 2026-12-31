"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultLocale, getMessages, type Locale } from "./messages";

const LocaleContext = createContext<Locale>(defaultLocale);

export function LocaleProvider(props: { locale: Locale; children: ReactNode }) {
  return (
    <LocaleContext.Provider value={props.locale}>
      {props.children}
    </LocaleContext.Provider>
  );
}

export function useMessages() {
  return getMessages(useContext(LocaleContext));
}
