import Link from "next/link";
import { identityPaths } from "@/modules/identity/composition";
import {
  Field,
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { recoverAction } from "../actions";

export default function RecoverAccessPage() {
  const { recovery, common } = getMessages();
  return (
    <Panel title={recovery.title} description={recovery.description}>
      <IdentityForm action={recoverAction} label={recovery.submit}>
        <LoginFields />
        <Field label={recovery.code} name="code" autoComplete="off" />
      </IdentityForm>
      <Link className="text-link" href={identityPaths.signIn}>
        {common.backToSignIn}
      </Link>
    </Panel>
  );
}
