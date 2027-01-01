import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { identityPaths } from "@/modules/identity/composition";
import { Panel } from "@/modules/identity/presentation/components";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Button } from "@/shared/presentation/ui/button";

export default function NotFound() {
  const { shell, common } = getMessages();
  return (
    <Panel title={shell.notFound} description={shell.notFoundDescription}>
      <Button asChild variant="outline">
        <Link href={identityPaths.access} prefetch={false}>
          <ArrowLeftIcon aria-hidden />
          {common.back}
        </Link>
      </Button>
    </Panel>
  );
}
