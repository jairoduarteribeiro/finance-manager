import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountRowActions } from "@/modules/identity/presentation/account-row-actions";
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
  vi.useRealTimers();
});

describe("identity forms", () => {
  it("labels credentials with hardened password toggle and accessible naming", () => {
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
    const username = screen.getByLabelText("Nome de usuário");
    expect(username.getAttribute("autocomplete")).toBe("username");
    expect(username.getAttribute("autocapitalize")).toBe("none");
    expect(username.getAttribute("autocorrect")).toBe("off");
    expect(username.getAttribute("spellcheck")).toBe("false");

    const passwordInput = screen.getByLabelText("Senha");
    expect(passwordInput.getAttribute("type")).toBe("password");
    expect(passwordInput.getAttribute("autocapitalize")).toBe("none");
    expect(passwordInput.getAttribute("spellcheck")).toBe("false");
    const toggle = screen.getByRole("button", { name: "Mostrar Senha" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(passwordInput.getAttribute("type")).toBe("text");
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle);
    expect(passwordInput.getAttribute("type")).toBe("password");
    expect(
      screen.getByLabelText("Código do autenticador").getAttribute("inputmode"),
    ).toBe("numeric");
    const description = screen
      .getByLabelText("Nova senha")
      .getAttribute("aria-describedby");
    expect(description).toBe(screen.getByText("Mínimo de 15 caracteres.").id);
  });

  it("submits fields, uses aria-disabled while pending, and preserves values on error", async () => {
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
      (await screen.findByRole("button", { name: "Aguarde…" })).getAttribute(
        "aria-disabled",
      ),
    ).toBe("true");
    await waitFor(() => {
      expect(action.mock.calls[0]?.[1].get("name")).toBe("Test Account");
    });
    resolve({
      error: "signInFailed",
      values: { name: "Test Account" },
    });
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("Nome").value).toBe(
      "Test Account",
    );
  });

  it("catches network rejections as inline connectionFailed instead of crashing", async () => {
    const action = vi.fn().mockRejectedValue(new Error("offline"));
    render(
      <IdentityForm action={action} label="Entrar">
        <Field label="Nome" name="name" />
      </IdentityForm>,
    );
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Alex" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Falha na conexão",
    );
  });

  it("announces a rejected reset with reverify link", async () => {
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
  });
});

describe("interactive feedback and helpers", () => {
  it("renders streamlined password checklist without false green max rule or optional boxes", () => {
    render(<PasswordChangeFields includeCurrentPassword />);
    const replacement = screen.getByLabelText("Nova senha");
    const confirmation = screen.getByLabelText("Confirme a nova senha");
    expect(screen.getByLabelText("Senha atual")).toBeDefined();
    expect(screen.queryByText("Letra maiúscula (A–Z)")).toBeNull();
    expect(screen.queryByText("No máximo 128 caracteres")).toBeNull();

    fireEvent.change(replacement, {
      target: { value: "MinhaSenhaForte123!" },
    });
    fireEvent.change(confirmation, {
      target: { value: "OutraSenhaForte123!" },
    });
    expect(
      screen.getByText("Pelo menos 15 caracteres (19/15)").closest("li")
        ?.textContent,
    ).toContain("Atendido:");
    expect(
      screen.getByText("As senhas não coincidem").closest("li")?.textContent,
    ).toContain("Não atendido:");

    fireEvent.change(confirmation, {
      target: { value: "MinhaSenhaForte123!" },
    });
    expect(
      screen.getByText("As senhas coincidem").closest("li")?.textContent,
    ).toContain("Atendido:");

    fireEvent.change(replacement, { target: { value: "a".repeat(129) } });
    expect(
      screen.getAllByText(/Limite excedido \(129\/128\)/)[0]?.closest("li")
        ?.textContent,
    ).toContain("Não atendido:");
  });

  it("replaces previous temporary password when running password then MFA reset in AccountRowActions", async () => {
    const resetPwd = vi.fn().mockResolvedValue({
      password: "first-temp-password",
      resetKind: "password",
    });
    const resetMfa = vi.fn().mockResolvedValue({
      password: "second-temp-password",
      resetKind: "mfa",
    });
    render(
      <AccountRowActions
        accountId="u1"
        accountName="Maria Silva"
        accountUsername="mariasilva"
        twoFactorEnabled
        resetAction={resetPwd}
        resetMfaAction={resetMfa}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Redefinir senha de Maria Silva" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Sim, redefinir senha" }),
    );
    expect(await screen.findByText("first-temp-password")).toBeDefined();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Redefinir segundo fator de Maria Silva",
      }),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Sim, redefinir segundo fator",
      }),
    );
    expect(await screen.findByText("second-temp-password")).toBeDefined();
    expect(screen.queryByText("first-temp-password")).toBeNull();
  });

  it("shows created account identity above CreateAccountForm and allows dismissing", async () => {
    const action = vi.fn().mockResolvedValue({
      password: "new-temp-password",
      createdAccount: { name: "Maria Silva", username: "mariasilva" },
    });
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
    expect(
      await screen.findByRole("heading", {
        level: 3,
        name: "Senha temporária para Maria Silva (mariasilva)",
      }),
    ).toBeDefined();
    expect(screen.getByText("new-temp-password")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Concluir e ocultar" }));
    expect(screen.queryByText("new-temp-password")).toBeNull();
  });

  it("keeps displaying issued password in ConfirmIdentityForm when hideTrigger flips true", async () => {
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
    expect(await screen.findByText("reset-temp-value")).toBeDefined();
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
    expect(screen.getByText("reset-temp-value")).toBeDefined();
  });

  it("confirms before regenerating recovery codes and allows hiding them", async () => {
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
    expect(await screen.findByText("regen-code-one")).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: "Concluir e ocultar códigos" }),
    );
    expect(screen.queryByText("regen-code-one")).toBeNull();
  });

  it("copies values, downloads with delayed revoke and feedback, and strips dismissed query param", async () => {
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
    window.history.replaceState(null, "", "/admin?status=password-changed");

    render(
      <main id="content" tabIndex={-1}>
        <h1>Admin</h1>
        <CopyButton value="secret-value" />
        <DownloadCodesButton codes={["code-1", "code-2"]} />
        <DismissibleSuccessAlert
          message="Senha atualizada."
          clearParam="status"
        />
      </main>,
    );
    expect(window.location.search).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Copiar" }));
    expect(
      await screen.findByRole("button", { name: "Copiado!" }),
    ).toBeDefined();
    expect(writeText).toHaveBeenCalledWith("secret-value");

    fireEvent.click(screen.getByRole("button", { name: "Baixar .txt" }));
    expect(createObjectURL).toHaveBeenCalled();
    expect(
      await screen.findByRole("button", { name: "Baixado!" }),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 1 }),
    );
  });

  it("renders status badges, MFA badges, and RecoveryCodesCard with remaining count", () => {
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
        <RecoveryCodesCard
          headingId="test-codes"
          remainingCount={2}
          reverifyHref="/verify-mfa"
        />
      </>,
    );
    expect(screen.getByText("Ativo")).toBeDefined();
    expect(screen.getByText("Senha temporária pendente")).toBeDefined();
    expect(screen.getByText("Senha temporária expirada")).toBeDefined();
    expect(screen.getByText("Segundo fator ativo")).toBeDefined();
    expect(screen.getByText("Segundo fator pendente")).toBeDefined();
    expect(screen.getByText("2 códigos ativos restantes")).toBeDefined();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Seus códigos de recuperação",
      }),
    ).toBeDefined();
  });
});
