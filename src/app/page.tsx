import Link from "next/link";
import {
  IdentityForm,
  LoginFields,
  Panel,
} from "@/modules/identity/presentation/components";
import { loginAction } from "./actions";

export default function Home() {
  return (
    <Panel title="Entrar" description="Acesse sua conta no Finance Manager.">
      <IdentityForm action={loginAction} label="Entrar">
        <LoginFields />
      </IdentityForm>
      <p className="help">Esqueceu a senha? Fale com o administrador.</p>
      <Link className="text-link" href="/recuperar">
        Recuperar acesso administrativo
      </Link>
    </Panel>
  );
}
