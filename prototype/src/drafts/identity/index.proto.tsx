import { definePrototype, type PrototypeProps } from "@protohq/cli";
import type { ReactNode } from "react";

import {
  Enroll,
  EnrollCodes,
  EnrollQr,
  Password,
  RecoverAccess,
  SignIn,
  VerifyMfa,
} from "./auth-screens";
import { AdminPanel, WorkspacePanel } from "./screens";

export const meta = definePrototype({
  title: "Sign-in and administration",
  states: [
    { id: "default", label: "Sign in" },
    { id: "recover", label: "Recover access" },
    { id: "password", label: "Password change" },
    { id: "enroll", label: "Set up MFA" },
    { id: "enroll-qr", label: "Set up MFA (QR code)" },
    { id: "enroll-codes", label: "Set up MFA (recovery codes)" },
    { id: "verify", label: "Verify MFA" },
    { id: "admin", label: "Admin panel" },
    { id: "workspace", label: "Financial workspace" },
  ],
});

const VIEWS = new Map<string, () => ReactNode>([
  ["default", () => <SignIn />],
  ["recover", () => <RecoverAccess />],
  ["password", () => <Password />],
  ["enroll", () => <Enroll />],
  ["enroll-qr", () => <EnrollQr />],
  ["enroll-codes", () => <EnrollCodes />],
  ["verify", () => <VerifyMfa />],
  ["admin", () => <AdminPanel />],
  ["workspace", () => <WorkspacePanel />],
]);

export default function Identity({ state }: PrototypeProps) {
  return VIEWS.get(state)?.() ?? <SignIn />;
}
