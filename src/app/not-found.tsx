import { ArrowRightIcon } from "lucide-react";

import { identityPaths } from "@/modules/identity/composition";
import { getMessages } from "@/modules/identity/presentation/messages";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";

export default function NotFound() {
  const { shell } = getMessages();
  return (
    <Panel title={shell.notFound} description={shell.notFoundDescription}>
      <Button asChild variant="outline">
        <a href={identityPaths.access}>
          {shell.goHome}
          <ArrowRightIcon aria-hidden />
        </a>
      </Button>
    </Panel>
  );
}
