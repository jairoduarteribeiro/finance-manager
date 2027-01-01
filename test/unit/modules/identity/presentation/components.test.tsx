import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AccountStatusBadge,
  MfaStatusBadge,
} from "@/modules/identity/presentation/account-status";
import {
  Field,
  IdentityForm,
  LoginFields,
  type FormState,
} from "@/modules/identity/presentation/components";
import { ConfirmIdentityForm } from "@/modules/identity/presentation/confirm-action";
import {
  CopyButton,
  DownloadCodesButton,
} from "@/modules/identity/presentation/copy-button";
import { CreateAccountForm } from "@/modules/identity/presentation/create-account-form";
import { DismissibleSuccessAlert } from "@/modules/identity/presentation/dismissible-alert";
import { PasswordChangeFields } from "@/modules/identity/presentation/interactive-fields";
import { OtpField } from "@/modules/identity/presentation/otp-field";
import { Panel } from "@/modules/identity/presentation/panel";
import {
  IssueRecoveryCodes,
  RecoveryCodesCard,
} from "@/modules/identity/presentation/recovery-codes";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("identity forms", () => {
  it("labels credentials and attaches password guidance without changing the accessible input name", () => {
    render(
      <Panel title="Entrar" description="Conta pessoal">
        <LoginFields />
        <OtpField />
        <Field label="Nova senha" name="new" hint="Mínimo de 15 caracteres." />
      </Panel>,
    );
    expect(screen.getByRole("region", { name: "Entrar" })).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 1, name: "Entrar" }),
    ).toBeDefined();
    expect(screen.getByText("Conta pessoal")).toBeDefined();
    expect(
      screen.getByLabelText("Nome de usuário").getAttribute("autocomplete"),
    ).toBe("username");
    const passwordInput = screen.getByLabelText("Senha");
    expect(passwordInput.getAttribute("type")).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(passwordInput.getAttribute("type")).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(passwordInput.getAttribute("type")).toBe("password");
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
      target: { value: "Test Account" },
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
      expect(action.mock.calls[0]?.[1].get("name")).toBe("Test Account");
    });
    resolve({ password: "example-temporary-password" });
    expect((await screen.findByRole("status")).textContent).toContain(
      "example-temporary-password",
    );
  });

  it("announces a rejected reset without displaying a credential", async () => {
    const action = vi.fn().mockResolvedValue({ error: "secondFactorRequired" });
    render(
      <IdentityForm
        action={action}
        label="Redefinir"
        secondary
        reverifyHref="/verify-mfa"
      >
        <input type="hidden" name="userId" value="member" />
      </IdentityForm>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Redefinir" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(
      "Confirme o segundo fator para continuar.",
    );
    expect(
      screen
        .getByRole("link", { name: "Confirmar segundo fator" })
        .getAttribute("href"),
    ).toBe("/verify-mfa");
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("interactive feedback and helpers", () => {
  it("updates password checklist live as the user types with screen-reader states", () => {
    render(<PasswordChangeFields />);
    const replacement = screen.getByLabelText("Nova senha");
    const confirmation = screen.getByLabelText("Confirme a nova senha");
    const hint = screen.getByText(
      "De 15 a 128 caracteres. Frases-senha são recomendadas.",
    );
    expect(replacement.getAttribute("aria-describedby")).toContain(hint.id);
    expect(confirmation.getAttribute("aria-describedby")).toBeTruthy();

    const minRule = screen.getByText("Pelo menos 15 caracteres (0/15)");
    expect(minRule.closest("li")?.textContent).toContain("Pendente:");
    const maxRule = screen.getByText("No máximo 128 caracteres");
    expect(maxRule.closest("li")?.textContent).toContain("Atendido:");
    const upperTip = screen.getByText("Letra maiúscula (A–Z)");
    expect(upperTip.closest("li")?.textContent).toContain("Dica opcional:");

    fireEvent.change(replacement, {
      target: { value: "MinhaSenhaForte123!" },
    });
    fireEvent.change(confirmation, {
      target: { value: "MinhaSenhaForte123!" },
    });
    expect(
      screen.getByText("Pelo menos 15 caracteres (15/15)").closest("li")
        ?.textContent,
    ).toContain("Atendido:");
    expect(
      screen.getByText("As senhas coincidem").closest("li")?.textContent,
    ).toContain("Atendido:");
    expect(
      screen.getByText("Letra maiúscula (A–Z)").closest("li")?.textContent,
    ).toContain("Dica atendida:");

    fireEvent.change(replacement, { target: { value: "a".repeat(129) } });
    expect(
      screen.getByText("No máximo 128 caracteres").closest("li")?.textContent,
    ).toContain("Não atendido:");
  });

  it("marks only unambiguous single-field server errors with aria-invalid", async () => {
    const createAction = vi
      .fn<(state: FormState, form: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({ error: "invalidEmail" })
      .mockResolvedValueOnce({ error: "duplicateAccount" });
    const { unmount } = render(<CreateAccountForm action={createAction} />);
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Silva" },
    });
    fireEvent.change(screen.getByLabelText("Nome de usuário"), {
      target: { value: "mariasilva" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "maria@example.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    const alert = await screen.findByRole("alert");
    expect(screen.getByLabelText("E-mail").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(
      screen.getByLabelText("E-mail").getAttribute("aria-describedby"),
    ).toBe(alert.id);
    expect(screen.getByLabelText("Nome").hasAttribute("aria-invalid")).toBe(
      false,
    );

    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    await waitFor(() => {
      expect(screen.getByLabelText("E-mail").hasAttribute("aria-invalid")).toBe(
        false,
      );
    });
    unmount();

    const changeAction = vi
      .fn<(state: FormState, form: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({ error: "passwordsDoNotMatch" });
    render(
      <IdentityForm action={changeAction} label="Salvar">
        <PasswordChangeFields />
      </IdentityForm>,
    );
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "MinhaSenhaForte123!" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a nova senha"), {
      target: { value: "OutraSenhaForte123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    const mismatchAlert = await screen.findByRole("alert");
    expect(
      screen
        .getByLabelText("Confirme a nova senha")
        .getAttribute("aria-invalid"),
    ).toBe("true");
    expect(
      screen
        .getByLabelText("Confirme a nova senha")
        .getAttribute("aria-describedby"),
    ).toContain(mismatchAlert.id);
    expect(
      screen.getByLabelText("Nova senha").hasAttribute("aria-invalid"),
    ).toBe(false);
  });

  it("preserves non-sensitive fields on error and clears on success when creating accounts", async () => {
    const action = vi
      .fn<(state: FormState, form: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({
        error: "duplicateAccount",
        values: {
          name: "Maria Silva",
          username: "mariasilva",
          email: "maria@example.test",
        },
      })
      .mockResolvedValueOnce({ password: "new-temp-password" });
    render(<CreateAccountForm action={action} reverifyHref="/verify-mfa" />);
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Maria Silva" },
    });
    fireEvent.change(screen.getByLabelText("Nome de usuário"), {
      target: { value: "mariasilva" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "maria@example.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "já está cadastrado",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Nome").value).toBe(
      "Maria Silva",
    );
    expect(screen.getByLabelText<HTMLInputElement>("E-mail").value).toBe(
      "maria@example.test",
    );
    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    expect((await screen.findByRole("status")).textContent).toContain(
      "new-temp-password",
    );
    expect(screen.getByLabelText<HTMLInputElement>("Nome").value).toBe("");
  });

  it("keeps displaying the issued password even if hideTrigger turns true after submission", async () => {
    const action = vi.fn().mockResolvedValue({ password: "reset-temp-value" });
    const { rerender } = render(
      <ConfirmIdentityForm
        action={action}
        triggerLabel="Redefinir segundo fator"
        confirmTitle="Confirmar?"
        confirmDescription="Remove o segundo fator."
        confirmLabel="Sim, redefinir"
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Redefinir segundo fator" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Sim, redefinir" }),
    );
    expect((await screen.findByRole("status")).textContent).toContain(
      "reset-temp-value",
    );
    rerender(
      <ConfirmIdentityForm
        action={action}
        hideTrigger
        triggerLabel="Redefinir segundo fator"
        confirmTitle="Confirmar?"
        confirmDescription="Remove o segundo fator."
        confirmLabel="Sim, redefinir"
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Redefinir segundo fator" }),
    ).toBeNull();
    expect(screen.getByRole("status").textContent).toContain(
      "reset-temp-value",
    );
  });

  it("hides ConfirmIdentityForm when hideTrigger is set without pending feedback", () => {
    const { container } = render(
      <ConfirmIdentityForm
        action={vi.fn()}
        hideTrigger
        triggerLabel="Redefinir segundo fator"
        confirmTitle="Confirmar?"
        confirmDescription="Remove o segundo fator."
        confirmLabel="Sim, redefinir"
      />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("requires confirmation before submitting destructive reset actions", async () => {
    const action = vi.fn().mockResolvedValue({ password: "reset-temp-value" });
    render(
      <ConfirmIdentityForm
        action={action}
        triggerLabel="Redefinir senha"
        confirmTitle="Confirmar redefinição?"
        confirmDescription="Encerra sessões ativas."
        confirmLabel="Sim, redefinir"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }));
    expect(action).not.toHaveBeenCalled();
    fireEvent.click(
      await screen.findByRole("button", { name: "Sim, redefinir" }),
    );
    expect((await screen.findByRole("status")).textContent).toContain(
      "reset-temp-value",
    );
  });

  it("confirms before regenerating recovery codes", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ codes: ["regen-code-one"] }));
    vi.stubGlobal("fetch", fetch);
    render(
      <IssueRecoveryCodes
        url="/api/mfa/recovery-codes"
        label="Gerar novos códigos"
        secondary
        confirm={{
          title: "Gerar novos códigos?",
          description: "Códigos antigos serão invalidados.",
          label: "Confirmar geração",
        }}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Gerar novos códigos" }),
    );
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(
      await screen.findByRole("button", { name: "Confirmar geração" }),
    );
    expect((await screen.findByRole("status")).textContent).toContain(
      "regen-code-one",
    );
  });

  it("copies values, downloads recovery codes, and dismisses success alerts", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const createObjectURL = vi.fn(() => "blob:test");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(
      <main id="content" tabIndex={-1}>
        <CopyButton value="secret-value" />
        <DownloadCodesButton codes={["code-1", "code-2"]} />
        <DismissibleSuccessAlert message="Senha atualizada." />
      </main>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(
      await screen.findByRole("button", { name: "Copiado!" }),
    ).toBeDefined();
    expect(writeText).toHaveBeenCalledWith("secret-value");
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe(
      "Copiado!",
    );

    fireEvent.click(screen.getByRole("button", { name: "Baixar .txt" }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:test");

    expect(screen.getByRole("status").textContent).toContain(
      "Senha atualizada.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.activeElement).toBe(document.getElementById("content"));
  });

  it("reports clipboard failures visibly and via a polite live region", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<CopyButton value="secret-value" />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(
      await screen.findByRole("button", { name: "Não foi possível copiar." }),
    ).toBeDefined();
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe(
      "Não foi possível copiar.",
    );
  });

  it("renders active, pending, and expired account status badges and MFA badges", () => {
    const now = new Date("2026-01-01T12:00:00Z");
    const future = new Date("2026-01-02T12:00:00Z");
    const past = new Date("2025-12-31T12:00:00Z");
    render(
      <>
        <AccountStatusBadge temporaryPasswordUntil={null} now={now} />
        <AccountStatusBadge temporaryPasswordUntil={future} now={now} />
        <AccountStatusBadge temporaryPasswordUntil={past} now={now} />
        <MfaStatusBadge enabled />
        <MfaStatusBadge enabled={false} />
        <RecoveryCodesCard headingId="test-codes" reverifyHref="/verify-mfa" />
      </>,
    );
    expect(screen.getByText("Ativo")).toBeDefined();
    expect(screen.getByText("Senha temporária pendente")).toBeDefined();
    expect(screen.getByText(/Expira em/)).toBeDefined();
    expect(screen.getByText("Senha temporária expirada")).toBeDefined();
    expect(screen.getByText("Segundo fator ativo")).toBeDefined();
    expect(screen.getByText("Segundo fator pendente")).toBeDefined();
    expect(
      screen.getByRole("heading", { level: 2, name: "Códigos de recuperação" }),
    ).toBeDefined();
  });
});
