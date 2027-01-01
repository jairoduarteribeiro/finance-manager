import { goToAccount } from "@/modules/identity/composition";
import { IdentityBoundary } from "../identity-ui";

async function AccessRedirect() {
  return goToAccount();
}

export default function AccessPage() {
  return (
    <IdentityBoundary>
      <AccessRedirect />
    </IdentityBoundary>
  );
}
