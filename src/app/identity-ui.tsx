import { Loader2Icon, LogOutIcon } from "lucide-react";
import { Suspense, type ReactNode } from "react";

import { getMessages } from "@/modules/identity/presentation/messages";
import { Button } from "@/shared/presentation/ui/button";
import { logoutAction } from "./actions";

export function LogoutButton() {
  const { common } = getMessages();
  return (
    <form action={logoutAction}>
      <Button variant="outline" type="submit">
        <LogOutIcon aria-hidden />
        {common.signOut}
      </Button>
    </form>
  );
}

export function IdentityBoundary({ children }: { children: ReactNode }) {
  const { shell } = getMessages();
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Loader2Icon
            className="size-4 animate-spin motion-reduce:animate-none"
            aria-hidden
          />
          {shell.loading}
        </p>
      }
    >
      {children}
    </Suspense>
  );
}
