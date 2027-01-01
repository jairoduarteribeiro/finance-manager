import type { ComponentProps } from "react";

type UrlLike = {
  pathname?: string | null;
  search?: string | null;
  hash?: string | null;
};

type NextOnlyProps = {
  as?: string | URL | UrlLike;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  passHref?: boolean;
  prefetch?: boolean | "auto" | "shell" | "prefetch" | "navigation" | null;
  locale?: string | false;
  legacyBehavior?: boolean;
  onNavigate?: (event: { preventDefault: () => void }) => void;
  transitionTypes?: string[];
};

type NextLinkProps = Omit<ComponentProps<"a">, "href"> &
  NextOnlyProps & {
    href: string | URL | UrlLike;
  };

function formatHref(href: NextLinkProps["href"]): string {
  if (typeof href === "string") {
    return href;
  }
  if (href instanceof URL) {
    return href.toString();
  }
  return `${href.pathname ?? ""}${href.search ?? ""}${href.hash ?? ""}`;
}

function stripNextProps(
  props: Omit<NextLinkProps, "href">,
): Omit<ComponentProps<"a">, "href"> {
  const anchorProps: Omit<NextLinkProps, "href"> = { ...props };
  delete anchorProps.as;
  delete anchorProps.replace;
  delete anchorProps.scroll;
  delete anchorProps.shallow;
  delete anchorProps.passHref;
  delete anchorProps.prefetch;
  delete anchorProps.locale;
  delete anchorProps.legacyBehavior;
  delete anchorProps.onNavigate;
  delete anchorProps.transitionTypes;
  return anchorProps;
}

export default function NextLinkStub({ href, ...rest }: NextLinkProps) {
  return <a href={formatHref(href)} {...stripNextProps(rest)} />;
}
