import Link from "next/link";
import { identityPaths } from "@/modules/identity/composition";
import {
  CodeField,
  IdentityForm,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { verifyAction } from "../actions";

export default function VerifyMfaPage() {
  const { mfa } = getMessages();
  return (
    <Panel title={mfa.title} description={mfa.description}>
      <IdentityForm action={verifyAction} label={mfa.submit}>
        <CodeField />
      </IdentityForm>
      <Link className="text-link" href={identityPaths.recoverAccess}>
        {mfa.useRecoveryCode}
      </Link>
    </Panel>
  );
}
