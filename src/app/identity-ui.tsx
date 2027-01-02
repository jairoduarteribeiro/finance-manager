import { Suspense, type ReactNode } from "react";

import { getMessages } from "@/modules/identity/presentation/messages";
import { LogoutForm } from "@/modules/identity/presentation/logout-form";
import { Card, CardContent, CardHeader } from "@/shared/presentation/ui/card";
import { logoutAction } from "./actions";

export function LogoutButton(props: {
  variant?: "outline" | "ghost";
  size?: "default" | "sm";
  className?: string;
  confirm?: {
    title: string;
    description: string;
    label: string;
  };
}) {
  return (
    <LogoutForm
      action={logoutAction}
      variant={props.variant}
      size={props.size}
      className={props.className}
      confirm={props.confirm}
    />
  );
}

export function IdentityBoundary(props: {
  children: ReactNode;
  label?: string;
}) {
  const { shell } = getMessages();
  const message = props.label ?? shell.loading;
  return (
    <Suspense
      fallback={
        <Card className="w-full max-w-[29rem]" aria-busy="true">
          <CardHeader>
            <h1 className="m-0 text-xl font-semibold tracking-tight text-foreground">
              {message}
            </h1>
          </CardHeader>
          <CardContent>
            <p role="status" className="m-0 text-sm text-muted-foreground">
              {shell.loading}
            </p>
          </CardContent>
        </Card>
      }
    >
      {props.children}
    </Suspense>
  );
}
