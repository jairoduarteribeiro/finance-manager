import { useId, type ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/presentation/ui/card";

export function Panel(props: {
  title: string;
  description?: string;
  className?: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <Card
      aria-labelledby={titleId}
      className={props.className ?? "w-full max-w-[29rem]"}
    >
      <CardHeader>
        <CardTitle as="h1" id={titleId}>
          {props.title}
        </CardTitle>
        {props.description && (
          <CardDescription>{props.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>{props.children}</CardContent>
    </Card>
  );
}
