import { ArrowLeftIcon, KeyRoundIcon } from "lucide-react";
import Link from "next/link";

import { identityPaths } from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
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
      <Link
        className="inline-flex w-fit items-center gap-1.5 text-sm text-accent-foreground underline underline-offset-4 hover:opacity-80"
        href={identityPaths.signIn}
      >
        <ArrowLeftIcon className="size-4 shrink-0" aria-hidden />
        {common.backToSignIn}
      </Link>
    </Panel>
  );
}
