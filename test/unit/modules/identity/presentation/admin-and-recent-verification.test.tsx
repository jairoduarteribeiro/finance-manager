import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathnameMock = vi.fn<() => string>(() => "/");

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
}));

import { ExpiryTimestamp } from "@/modules/identity/presentation/account-status";
import { AdminAccountControls } from "@/modules/identity/presentation/admin-account-controls";
import {
  AdminDirectory,
  type AdminAccountItem,
} from "@/modules/identity/presentation/admin-directory";
import { BrandLink } from "@/modules/identity/presentation/brand-link";
import { ChangePasswordForm } from "@/modules/identity/presentation/change-password-form";
import {
  Field,
  IdentityForm,
  type FormState,
} from "@/modules/identity/presentation/components";
import { CreateAccountForm } from "@/modules/identity/presentation/create-account-form";
import { LogoutForm } from "@/modules/identity/presentation/logout-form";
import { getMessages } from "@/modules/identity/presentation/messages";
import { OtpField } from "@/modules/identity/presentation/otp-field";
import {
  LocalTimeText,
  RecentVerificationDialog,
  RecentVerificationStatus,
} from "@/modules/identity/presentation/recent-verification";
import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";
import { WorkspaceRecoverySection } from "@/modules/identity/presentation/workspace-recovery-section";
import { Badge } from "@/shared/presentation/ui/badge";
import { Separator } from "@/shared/presentation/ui/separator";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  pathnameMock.mockReset();
  pathnameMock.mockReturnValue("/");
});

const NOW_ISO = "2027-01-02T12:00:00.000Z";
const FUTURE_ISO = "2027-01-02T18:00:00.000Z";
const PAST_ISO = "2027-01-01T10:00:00.000Z";

function makeAccount(
  overrides: Partial<AdminAccountItem> = {},
): AdminAccountItem {
  return {
    id: "user-1",
    name: "Ana Silva",
    username: "anasilva",
    email: "ana@example.test",
    temporaryPasswordUntilIso: null,
    twoFactorEnabled: true,
    ...overrides,
  };
}

describe("ExpiryTimestamp and LocalTimeText SSR snapshots", () => {
  it("renders ExpiryTimestamp and LocalTimeText cleanly on the server without throwing", () => {
    const expiryHtml = renderToStaticMarkup(
      <ExpiryTimestamp iso={FUTURE_ISO} />,
    );
    expect(expiryHtml).toContain("Expira em");
    expect(expiryHtml).toContain("UTC");

    const localTimeHtml = renderToStaticMarkup(
      <LocalTimeText iso={FUTURE_ISO} />,
    );
    expect(localTimeHtml).toContain("UTC");
  });
});

describe("AdminDirectory", () => {
  it("shows the empty state when there are no accounts", () => {
    render(
      <AdminDirectory
        accounts={[]}
        nowIso={NOW_ISO}
        resetAction={vi.fn(() => Promise.resolve({}))}
        resetMfaAction={vi.fn(() => Promise.resolve({}))}
      />,
    );
    expect(screen.getByText("Nenhum usuário cadastrado ainda.")).toBeDefined();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("summarizes counts, searches, filters, clears search, and paginates", () => {
    const accounts: AdminAccountItem[] = [
      makeAccount({ id: "u1", name: "Ana Ativa", username: "anaativa" }),
      makeAccount({
        id: "u2",
        name: "Bruno Pendente",
        username: "brunopend",
        email: "bruno@example.test",
        temporaryPasswordUntilIso: FUTURE_ISO,
        twoFactorEnabled: false,
      }),
      makeAccount({
        id: "u3",
        name: "Carla Expirada",
        username: "carlaexp",
        email: "carla@example.test",
        temporaryPasswordUntilIso: PAST_ISO,
        twoFactorEnabled: false,
      }),
      ...Array.from({ length: 19 }, (_, index) =>
        makeAccount({
          id: `extra-${String(index)}`,
          name: `Usuario Extra ${String(index)}`,
          username: `extrauser${String(index)}`,
          email: `extra${String(index)}@example.test`,
        }),
      ),
    ];

    render(
      <AdminDirectory
        accounts={accounts}
        nowIso={NOW_ISO}
        resetAction={vi.fn(() => Promise.resolve({}))}
        resetMfaAction={vi.fn(() => Promise.resolve({}))}
      />,
    );

    expect(screen.getByText(/22 usuários/)).toBeDefined();
    expect(screen.getByText(/1 expirado/)).toBeDefined();
    expect(screen.getByText(/2 sem 2FA/)).toBeDefined();

    const showMore = screen.getByRole("button", { name: "Mostrar mais (2)" });
    fireEvent.click(showMore);
    expect(screen.getByText("Usuario Extra 18")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Ativos" }));
    expect(screen.getByText("Ana Ativa")).toBeDefined();
    expect(screen.queryByText("Bruno Pendente")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Senha pendente" }));
    expect(screen.getByText("Bruno Pendente")).toBeDefined();
    expect(screen.queryByText("Ana Ativa")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Expirados" }));
    expect(screen.getByText("Carla Expirada")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Sem 2FA" }));
    expect(screen.getByText("Bruno Pendente")).toBeDefined();
    expect(screen.getByText("Carla Expirada")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "carla@example.test" } });
    expect(screen.getByText("Carla Expirada")).toBeDefined();
    expect(screen.queryByText("Ana Ativa")).toBeNull();

    fireEvent.change(search, { target: { value: "naoexiste" } });
    expect(
      screen.getByText("Nenhum usuário encontrado para este filtro."),
    ).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(screen.getByText("Ana Ativa")).toBeDefined();
  });

  it("retains a reset row and issued password when revalidation removes it from the active filter", async () => {
    const activeAccount = makeAccount({
      id: "u-active",
      name: "Ana Ativa",
      username: "anaativa",
      temporaryPasswordUntilIso: null,
      twoFactorEnabled: true,
    });
    const resetAction = vi.fn(() =>
      Promise.resolve({
        password: "reset-temp-password-1234",
        resetKind: "password" as const,
      }),
    );
    const resetMfaAction = vi.fn(() => Promise.resolve({}));

    const { rerender } = render(
      <AdminDirectory
        accounts={[activeAccount]}
        nowIso={NOW_ISO}
        resetAction={resetAction}
        resetMfaAction={resetMfaAction}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ativos" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Redefinir senha de Ana Ativa" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Sim, redefinir senha" }),
    );

    expect(await screen.findByText("reset-temp-password-1234")).toBeDefined();

    rerender(
      <AdminDirectory
        accounts={[{ ...activeAccount, temporaryPasswordUntilIso: FUTURE_ISO }]}
        nowIso={NOW_ISO}
        resetAction={resetAction}
        resetMfaAction={resetMfaAction}
      />,
    );

    expect(screen.getByText("reset-temp-password-1234")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Concluir e ocultar" }));
    expect(screen.queryByText("reset-temp-password-1234")).toBeNull();
    expect(
      screen.getByText("Nenhum usuário encontrado para este filtro."),
    ).toBeDefined();
  });

  it("runs inline verification and retries MFA reset after secondFactorRequired", async () => {
    const account = makeAccount({
      id: "u-mfa",
      name: "Diego Costa",
      username: "diegocosta",
      twoFactorEnabled: true,
    });
    const resetAction = vi.fn(() => Promise.resolve({}));
    const resetMfaAction = vi
      .fn<(state: FormState, data: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({ error: "secondFactorRequired" })
      .mockResolvedValueOnce({
        password: "mfa-reset-temp-password-5678",
        resetKind: "mfa",
      });
    const verifyAction = vi.fn(() =>
      Promise.resolve({
        verified: true,
        verifiedUntil: FUTURE_ISO,
      }),
    );

    render(
      <AdminDirectory
        accounts={[account]}
        nowIso={NOW_ISO}
        resetAction={resetAction}
        resetMfaAction={resetMfaAction}
        verifyAction={verifyAction}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Redefinir segundo fator de Diego Costa",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Sim, redefinir segundo fator" }),
    );

    const reverifyBtn = await screen.findByRole("button", {
      name: "Confirmar segundo fator",
    });
    fireEvent.click(reverifyBtn);

    const otpInput = await screen.findByLabelText("Código do autenticador");
    fireEvent.change(otpInput, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      await screen.findByText("mfa-reset-temp-password-5678"),
    ).toBeDefined();
    expect(verifyAction).toHaveBeenCalledTimes(1);
    expect(resetMfaAction).toHaveBeenCalledTimes(2);
  });

  it("surfaces connectionFailed when a reset action rejects", async () => {
    const resetAction = vi.fn(() => Promise.reject(new Error("network")));

    render(
      <AdminDirectory
        accounts={[makeAccount()]}
        nowIso={NOW_ISO}
        resetAction={resetAction}
        resetMfaAction={vi.fn(() => Promise.resolve({}))}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Redefinir senha de Ana Silva" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Sim, redefinir senha" }),
    );

    expect(await screen.findByRole("alert")).toBeDefined();
  });
});

describe("RecentVerificationStatus, RecentVerificationDialog, and AdminAccountControls", () => {
  it("transitions from active to expired as time advances", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T12:00:00.000Z"));
    const onVerifyClick = vi.fn();

    render(
      <RecentVerificationStatus
        expiresAtIso="2027-01-02T12:00:10.000Z"
        onVerifyClick={onVerifyClick}
      />,
    );

    expect(screen.getByText(/Verificação recente ativa até/)).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(15_000);
    });

    expect(screen.getByText(/Verificação recente expirada/)).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar segundo fator" }),
    );
    expect(onVerifyClick).toHaveBeenCalledTimes(1);
  });

  it("validates OTP length, handles invalid code and errors, and confirms inline", async () => {
    const onOpenChange = vi.fn();
    const onVerified = vi.fn();
    const action = vi
      .fn<(state: FormState, data: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({ error: "invalidMfaCode" })
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ verified: true, verifiedUntil: FUTURE_ISO });

    render(
      <RecentVerificationDialog
        open
        onOpenChange={onOpenChange}
        action={action}
        onVerified={onVerified}
      />,
    );

    fireEvent.change(screen.getByLabelText("Código do autenticador"), {
      target: { value: "12" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(action).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Código do autenticador"), {
      target: { value: "111111" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    await waitFor(() => {
      expect(action).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(
        screen.getByLabelText<HTMLInputElement>("Código do autenticador").value,
      ).toBe("");
    });

    fireEvent.change(screen.getByLabelText("Código do autenticador"), {
      target: { value: "222222" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    await waitFor(() => {
      expect(action).toHaveBeenCalledTimes(2);
    });

    fireEvent.change(screen.getByLabelText("Código do autenticador"), {
      target: { value: "654321" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    await waitFor(() => {
      expect(onVerified).toHaveBeenCalledWith(FUTURE_ISO);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("updates AdminAccountControls badge after inline verification", async () => {
    const future = new Date(Date.now() + 300_000).toISOString();
    const verifyAction = vi.fn(() =>
      Promise.resolve({
        verified: true,
        verifiedUntil: future,
      }),
    );

    render(
      <AdminAccountControls
        initialExpiresAtIso={null}
        changePasswordHref="/change-password"
        verifyAction={verifyAction}
        logoutSlot={<button type="button">Sair</button>}
      />,
    );

    expect(screen.getByText(/Verificação recente expirada/)).toBeDefined();
    const verifyButtons = screen.getAllByRole("button", {
      name: "Confirmar segundo fator",
    });
    expect(verifyButtons).toHaveLength(2);
    fireEvent.click(verifyButtons[0]);
    expect(
      await screen.findByLabelText("Código do autenticador"),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    fireEvent.click(verifyButtons[1]);
    const otpInput = await screen.findByLabelText("Código do autenticador");
    fireEvent.change(otpInput, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      await screen.findByText(/Verificação recente ativa até/),
    ).toBeDefined();
  });
});

describe("WorkspaceRecoverySection, ChangePasswordForm, LogoutForm, and BrandLink", () => {
  it("toggles WorkspaceRecoverySection and auto-expands when codes are low", () => {
    const { rerender } = render(
      <WorkspaceRecoverySection
        headingId="ws-codes"
        remainingCount={6}
        reverifyHref="/verify-mfa"
      />,
    );
    expect(screen.getByText("6 códigos ativos restantes")).toBeDefined();
    expect(
      screen.queryByRole("button", { name: "Gerar novos códigos" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Gerenciar códigos" }));
    expect(
      screen.getByRole("button", { name: "Gerar novos códigos" }),
    ).toBeDefined();

    rerender(
      <WorkspaceRecoverySection
        key="low"
        headingId="ws-codes-low"
        remainingCount={2}
      />,
    );
    expect(screen.getByText("2 códigos ativos restantes")).toBeDefined();
    expect(
      screen.getByText(/Restam poucos códigos de recuperação/),
    ).toBeDefined();
  });

  it("opens inline verification modal from ChangePasswordForm", async () => {
    const action = vi.fn(() =>
      Promise.resolve({
        error: "secondFactorRequired" as const,
      }),
    );
    const verifyAction = vi.fn(() => Promise.resolve({ verified: true }));

    render(
      <ChangePasswordForm
        action={action}
        label="Salvar nova senha"
        verifyAction={verifyAction}
      >
        <Field label="Nova senha" name="replacement" />
      </ChangePasswordForm>,
    );

    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "valid-long-passphrase-12345" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    const verifyBtn = await screen.findByRole("button", {
      name: "Confirmar segundo fator",
    });
    fireEvent.click(verifyBtn);
    fireEvent.change(await screen.findByLabelText("Código do autenticador"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    await waitFor(() => {
      expect(verifyAction).toHaveBeenCalledTimes(1);
    });
  });

  it("renders LogoutForm in direct and confirm-dialog modes", () => {
    const action = vi.fn(() => Promise.resolve(undefined));
    const { rerender } = render(
      <LogoutForm action={action} className="w-full" />,
    );
    expect(screen.getByRole("button", { name: "Sair" })).toBeDefined();

    rerender(
      <LogoutForm
        action={action}
        confirm={{
          title: "Sair agora?",
          description: "Você perderá o progresso.",
          label: "Confirmar saída",
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    const confirmBtn = screen.getByRole("button", { name: "Confirmar saída" });
    expect(confirmBtn).toBeDefined();
    fireEvent.click(confirmBtn);
  });

  it("renders BrandLink as static span on static paths and anchor to /access elsewhere", () => {
    pathnameMock.mockReturnValue("/admin");
    const { rerender } = render(<BrandLink />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(
      screen.getByText("Finance Manager").closest("span[aria-current='page']"),
    ).not.toBeNull();

    pathnameMock.mockReturnValue("/change-password");
    rerender(<BrandLink />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(
      screen.getByText("Finance Manager").closest("span[aria-current='page']"),
    ).toBeNull();

    pathnameMock.mockReturnValue("/verify-mfa");
    rerender(<BrandLink />);
    const link = screen.getByRole("link", { name: "Finance Manager" });
    expect(link.getAttribute("href")).toBe("/access");
  });
});

describe("SetupMfa card, steps, deadline, and IdentityForm client validation", () => {
  it("renders SetupMfa with card, step indicator, deadline alert, mobile QR toggle, and back button", async () => {
    const begin = vi.fn(() =>
      Promise.resolve({
        qr: "data:image/png;base64,AAA",
        setupKey: "ABCD EFGH IJKL MNOP",
        totpUri: "otpauth://totp/Finance:user?secret=ABCDEFGHIJKLMNOP",
      }),
    );

    const { rerender } = render(
      <SetupMfa
        withCard
        begin={begin}
        finish={vi.fn(() => Promise.resolve({ codes: ["AAAA-BBBB"] }))}
        recoveryExpiresAtIso={FUTURE_ISO}
        banner={<p>Banner de teste</p>}
        footer={<p>Rodapé de teste</p>}
      />,
    );

    expect(screen.getByText("Banner de teste")).toBeDefined();
    expect(screen.getByText("Rodapé de teste")).toBeDefined();
    expect(screen.getByText(/Você tem até/)).toBeDefined();
    expect(
      screen.getByRole("navigation", { name: /Etapa 1 de 3/ }),
    ).toBeDefined();

    fireEvent.change(screen.getByLabelText("Senha atual"), {
      target: { value: "my-secret-passphrase-12345" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Configurar autenticador" }),
    );

    expect(
      await screen.findByRole("navigation", { name: /Etapa 2 de 3/ }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Abrir no aplicativo autenticador" }),
    ).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar QR code" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(
      await screen.findByRole("navigation", { name: /Etapa 1 de 3/ }),
    ).toBeDefined();

    rerender(
      <SetupMfa
        withCard
        configured
        begin={begin}
        accountLink={<a href="/admin">Ir ao painel</a>}
      />,
    );
    expect(
      screen.getByText("Seu autenticador está configurado."),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir ao painel" })).toBeDefined();
  });

  it("validates required inputs, OTP digits, clears errors on change, and handles thrown errors in IdentityForm", async () => {
    const action = vi.fn(() => Promise.reject(new Error("offline")));

    render(
      <IdentityForm action={action} label="Enviar">
        <Field label="Nome de usuário" name="username" />
        <OtpField />
      </IdentityForm>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(action).not.toHaveBeenCalled();

    const usernameInput = screen.getByLabelText("Nome de usuário");
    fireEvent.change(usernameInput, { target: { value: "anasilva" } });
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByRole("alert")).toBeDefined();

    fireEvent.change(screen.getByLabelText("Código do autenticador"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("allows alphanumeric recovery code inputs named code without triggering 6-digit OTP validation", async () => {
    const recoveryAction = vi.fn(() => Promise.resolve({}));
    render(
      <IdentityForm action={recoveryAction} label="Recuperar">
        <Field label="Código de recuperação" name="code" autoComplete="off" />
      </IdentityForm>,
    );
    fireEvent.change(screen.getByLabelText("Código de recuperação"), {
      target: { value: "kCIinfQbAyaMWY_JrMi6GJs6OaPOkyev" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Recuperar" }));
    await waitFor(() => {
      expect(recoveryAction).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("rethrows Next.js redirect errors, handles short OTP validation, and covers CreateAccountForm inline verify", async () => {
    const redirectError = Object.assign(new Error("NEXT_REDIRECT"), {
      digest: "NEXT_REDIRECT;replace;/admin;307;",
    });
    const redirectAction = vi.fn(() => Promise.reject(redirectError));
    const { runFormAction } =
      await import("@/modules/identity/presentation/form-submit");
    await expect(
      runFormAction(redirectAction, {}, new FormData()),
    ).rejects.toBe(redirectError);

    const createAction = vi
      .fn<(state: FormState, data: FormData) => Promise<FormState>>()
      .mockResolvedValueOnce({ error: "secondFactorRequired" })
      .mockResolvedValueOnce({
        password: "created-temp-password-9999",
        createdAccount: { name: "Eva Lima", username: "evalima" },
      });
    const verifyAction = vi.fn(() => Promise.resolve({ verified: true }));
    render(
      <CreateAccountForm
        action={createAction}
        reverifyHref="/verify-mfa"
        verifyAction={verifyAction}
      />,
    );
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Eva Lima" },
    });
    fireEvent.change(screen.getByLabelText("Nome de usuário"), {
      target: { value: "evalima" },
    });
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "eva@example.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar usuário" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Confirmar segundo fator" }),
    );
    fireEvent.change(await screen.findByLabelText("Código do autenticador"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(await screen.findByText("created-temp-password-9999")).toBeDefined();
  });

  it("formats singular/plural pt-BR message helpers and renders shared Separator and Badge variants", () => {
    const messages = getMessages("pt-BR");
    expect(messages.shell.errorReference("abc")).toContain("abc");
    expect(messages.shell.themeTrigger("Claro")).toBe("Tema: Claro");
    expect(messages.common.greeting("Ana")).toBe("Olá, Ana.");
    expect(messages.common.accountContext("Ana")).toBe("Conta: Ana");
    expect(messages.common.accountContext("Ana", "anasilva")).toBe(
      "Conta: Ana (anasilva)",
    );
    expect(messages.signIn.activeSessionTitle("Ana")).toContain("Ana");
    expect(messages.financialWorkspace.greeting("Ana")).toContain("Ana");
    expect(messages.admin.usersCount(1)).toBe("1 usuário");
    expect(messages.admin.summaryExpired(2)).toBe("2 expirados");
    expect(messages.admin.summaryMfaPending(1)).toBe("1 sem 2FA");
    expect(messages.admin.usernameLowercasePreview("ana")).toContain("ana");
    expect(messages.mfa.stepUpDescription("/admin")).toContain("/admin");
    expect(messages.mfa.recoveryCodesCountActive(1)).toBe(
      "1 código ativo restante",
    );
    expect(messages.mfa.recoveryCodesStatusReady(1)).toContain("1 código");
    expect(messages.mfa.recoveryCodesStatusReady(8)).toContain("8 códigos");

    render(
      <div>
        <Separator />
        <Separator orientation="vertical" decorative={false} />
        <Badge variant="secondary">Etiqueta</Badge>
        <ChangePasswordForm
          action={vi.fn(() => Promise.resolve({}))}
          label="Salvar"
        >
          <Field label="Nova senha" name="replacement" />
        </ChangePasswordForm>
        <LogoutForm action={vi.fn(() => Promise.resolve(undefined))} />
      </div>,
    );
    expect(screen.getByRole("separator")).toBeDefined();
    expect(screen.getByText("Etiqueta")).toBeDefined();
  });
});
