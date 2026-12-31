import Link from "next/link";
import { identityPaths } from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";

export default function NotFound() {
  const { shell, common } = getMessages();
  return (
    <Panel title={shell.notFound}>
      <Link href={identityPaths.signIn} className="text-link">
        {common.backToSignIn}
      </Link>
    </Panel>
  );
}
