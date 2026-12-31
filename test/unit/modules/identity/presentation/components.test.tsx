import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CodeField,
  Field,
  IdentityForm,
  LoginFields,
  Panel,
  type FormState,
} from "@/modules/identity/presentation/components";

describe("identity forms", () => {
  it("labels credentials and attaches password guidance without changing the accessible input name", () => {
    render(
      <Panel title="Entrar" description="Conta pessoal">
        <LoginFields />
        <CodeField />
        <Field label="Nova senha" name="new" hint="Mínimo de 15 caracteres." />
      </Panel>,
    );
    expect(screen.getByRole("region", { name: "Entrar" })).toBeDefined();
    expect(screen.getByText("Conta pessoal")).toBeDefined();
    expect(
      screen.getByLabelText("Nome de usuário").getAttribute("autocomplete"),
    ).toBe("username");
    expect(screen.getByLabelText("Senha").getAttribute("type")).toBe(
      "password",
    );
    expect(
      screen.getByLabelText("Código do autenticador").getAttribute("inputmode"),
    ).toBe("numeric");
    const description = screen
      .getByLabelText("Nova senha")
      .getAttribute("aria-describedby");
    expect(description).toBe(screen.getByText("Mínimo de 15 caracteres.").id);
  });

  it("submits fields, prevents a duplicate submission, and shows the one-time password from the action", async () => {
    const { promise, resolve } = Promise.withResolvers<FormState>();
    const action = vi.fn<
      (state: FormState, form: FormData) => Promise<FormState>
    >(() => promise);
    render(
      <IdentityForm action={action} label="Criar usuário">
        <Field label="Nome" name="name" />
      </IdentityForm>,
    );
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Pessoa de teste" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    expect(
      (
        await screen.findByRole("button", {
          name: "Aguarde…",
        })
      ).hasAttribute("disabled"),
    ).toBe(true);
    await waitFor(() => {
      expect(action.mock.calls[0]?.[1].get("name")).toBe("Pessoa de teste");
    });
    resolve({ password: "example-temporary-password" });
    expect((await screen.findByRole("status")).textContent).toContain(
      "example-temporary-password",
    );
  });

  it("announces a rejected reset without displaying a credential", async () => {
    const action = vi
      .fn()
      .mockResolvedValue({ error: "Confirme o segundo fator." });
    render(
      <IdentityForm action={action} label="Redefinir" secondary>
        <input type="hidden" name="userId" value="member" />
      </IdentityForm>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Redefinir" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Confirme o segundo fator.",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });
});
