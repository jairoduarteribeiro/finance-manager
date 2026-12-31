"use client";

import { Panel } from "@/modules/identity/presentation/components";
import { useMessages } from "@/modules/identity/presentation/locale";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { shell } = useMessages();
  return (
    <Panel title={shell.error}>
      <button className="button" type="button" onClick={reset}>
        {shell.retry}
      </button>
    </Panel>
  );
}
