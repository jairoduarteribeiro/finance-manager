import { Suspense, type ReactNode } from "react";
import { getMessages } from "@/modules/identity/presentation/messages";
import { logoutAction } from "./actions";

export function LogoutButton() {
  const { common } = getMessages();
  return (
    <form action={logoutAction}>
      <button className="button secondary">{common.signOut}</button>
    </form>
  );
}

export function IdentityBoundary({ children }: { children: ReactNode }) {
  const { shell } = getMessages();
  return (
    <Suspense fallback={<p role="status">{shell.loading}</p>}>
      {children}
    </Suspense>
  );
}
