"use client";

import { RefreshCwIcon } from "lucide-react";

import { useMessages } from "@/modules/identity/presentation/locale";
import { Panel } from "@/modules/identity/presentation/panel";
import { Button } from "@/shared/presentation/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const { shell } = useMessages();
  return (
    <Panel title={shell.error}>
      <Button type="button" onClick={retry}>
        <RefreshCwIcon aria-hidden />
        {shell.retry}
      </Button>
    </Panel>
  );
}
