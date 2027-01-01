import { LifeBuoyIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";

import { identityPaths } from "@/modules/identity/composition";
import {
  IdentityForm,
  LoginFields,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { loginAction } from "./actions";

export default function Home() {
  const { signIn } = getMessages();
  return (
    <Panel title={signIn.title} description={signIn.description}>
      <IdentityForm action={loginAction} label={signIn.title}>
        <LoginFields />
      </IdentityForm>
      <Separator />
      <div className="grid gap-3 text-sm">
        <p className="m-0 flex items-center gap-2 text-muted-foreground">
          <LifeBuoyIcon className="size-4 shrink-0" aria-hidden />
          {signIn.help}
        </p>
        <Button variant="outline" asChild className="w-full">
          <Link href={identityPaths.recoverAccess}>
            <ShieldCheckIcon aria-hidden />
            {signIn.recover}
          </Link>
        </Button>
      </div>
    </Panel>
  );
}
