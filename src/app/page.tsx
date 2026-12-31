import Link from "next/link";
import { identityPaths } from "@/modules/identity/composition";
import {
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { loginAction } from "./actions";

export default function Home() {
  const { signIn } = getMessages();
  return (
    <Panel title={signIn.title} description={signIn.description}>
      <IdentityForm action={loginAction} label={signIn.title}>
        <LoginFields />
      </IdentityForm>
      <p className="help">{signIn.help}</p>
      <Link className="text-link" href={identityPaths.recoverAccess}>
        {signIn.recover}
      </Link>
    </Panel>
  );
}
