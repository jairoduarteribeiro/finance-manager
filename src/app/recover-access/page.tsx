import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";
import Link from "next/link";

import { identityPaths } from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  LoginFields,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";
import { Separator } from "@/shared/presentation/ui/separator";
import { recoverAction } from "../actions";

export default function RecoverAccessPage() {
  const { recovery, common } = getMessages();
  return (
    <Panel title={recovery.title} description={recovery.description}>
      <IdentityForm action={recoverAction} label={recovery.submit}>
        <LoginFields />
        <Field
          label={recovery.code}
          name="code"
          autoComplete="off"
          placeholder={recovery.codePlaceholder}
          icon={
            <KeyRoundIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden
            />
          }
        />
      </IdentityForm>
      <Separator />
      <Button variant="outline" asChild className="w-full">
        <Link href={identityPaths.signIn}>
          <ArrowLeftIcon aria-hidden />
          {common.backToSignIn}
        </Link>
      </Button>
    </Panel>
  );
}
