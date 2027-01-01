import { LifeBuoyIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";

import { identityPaths } from "@/modules/identity/composition";
import {
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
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
      <div className="grid gap-2 text-sm">
        <p className="m-0 flex items-center gap-2 text-muted-foreground">
          <LifeBuoyIcon className="size-4 shrink-0" aria-hidden />
          {signIn.help}
        </p>
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-accent-foreground underline underline-offset-4 hover:opacity-80"
          href={identityPaths.recoverAccess}
        >
          <ShieldCheckIcon className="size-4 shrink-0" aria-hidden />
          {signIn.recover}
        </Link>
      </div>
    </Panel>
  );
}
