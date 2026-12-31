import { ptBR } from "./pt-br";

export type Locale = "pt-BR";
type MessageCatalog = typeof ptBR;
export type FormErrorCode = keyof MessageCatalog["errors"];

const catalogs: Record<Locale, MessageCatalog> = { "pt-BR": ptBR };

export const defaultLocale: Locale = "pt-BR";

export function getMessages(locale: Locale = defaultLocale): MessageCatalog {
  return catalogs[locale];
}

export function isFormErrorCode(value: unknown): value is FormErrorCode {
  return typeof value === "string" && Object.hasOwn(ptBR.errors, value);
}
