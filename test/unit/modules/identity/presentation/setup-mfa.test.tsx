import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SetupMfa } from "@/modules/identity/presentation/setup-mfa";

const setup = {
  qr: "data:image/png;base64,ZW1wdHk=",
  setupKey: "JBSWY3DPEHPK3PXP",
  totpUri: "otpauth://totp/Finance%20Manager:alex?secret=JBSWY3DPEHPK3PXP",
};
const finishUrl = "/api/mfa/enroll";
afterEach(() => vi.unstubAllGlobals());

async function openSetup(
  props: Omit<Parameters<typeof SetupMfa>[0], "begin"> = {},
) {
  const begin = vi.fn().mockResolvedValue(setup);
  render(<SetupMfa {...props} begin={begin} />);
  fireEvent.change(screen.getByLabelText("Senha atual"), {
    target: { value: "fixture password" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Configurar autenticador" }),
  );
  await screen.findByText("JBSW Y3DP EHPK 3PXP");
}

function enterCode() {
  fireEvent.change(screen.getByLabelText("Código do autenticador"), {
    target: { value: "123456" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Confirmar configuração" }),
  );
}

describe("MFA enrollment UI", () => {
  it("keeps configured accounts out of the enrollment form with help copy", () => {
    render(
      <SetupMfa
        begin={vi.fn()}
        configured
        accountLink={<a href="#dashboard">Painel</a>}
      />,
    );
    expect(screen.getByText(/Seu autenticador está configurado/)).toBeDefined();
    expect(screen.getByText(/redefinir seu segundo fator/)).toBeDefined();
    expect(
      screen.getByRole("link", { name: "Painel" }).getAttribute("href"),
    ).toBe("#dashboard");
    expect(screen.queryByLabelText("Senha atual")).toBeNull();
  });

  it("announces enrollment errors before showing a QR code", async () => {
    render(
      <SetupMfa
        begin={vi.fn().mockResolvedValue({ error: "invalidCurrentPassword" })}
      />,
    );
    fireEvent.change(screen.getByLabelText("Senha atual"), {
      target: { value: "fixture password" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Configurar autenticador" }),
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Confira a senha atual.",
    );
    expect(
      screen.getByLabelText("Senha atual").getAttribute("aria-invalid"),
    ).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders otpauth link, grouped key, short live announcement, and gates exit until acknowledged", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ codes: ["backup-one", 123] }));
    vi.stubGlobal("fetch", fetch);
    await openSetup({
      finishUrl,
      accountLink: <a href="#dashboard">Ir ao painel</a>,
    });
    expect(
      screen
        .getByRole("link", { name: "Abrir no aplicativo autenticador" })
        .getAttribute("href"),
    ).toBe(setup.totpUri);
    enterCode();
    expect((await screen.findByRole("status")).textContent).toBe(
      "1 código de recuperação gerado. Salve-o agora; ele será exibido apenas uma vez.",
    );
    expect(screen.getByText("backup-one")).toBeDefined();
    expect(screen.queryByText("123", { exact: true })).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Ir ao painel" })
        .closest("[aria-disabled='true']"),
    ).not.toBeNull();
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /Confirmo que salvei meus códigos/,
      }),
    );
    expect(
      screen
        .getByRole("link", { name: "Ir ao painel" })
        .closest("[aria-disabled='true']"),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: "Ir ao painel" }).getAttribute("href"),
    ).toBe("#dashboard");
    expect(fetch).toHaveBeenCalledWith(
      finishUrl,
      expect.objectContaining({ method: "POST", body: "123456" }),
    );
  });

  it.each([
    [
      { error: "invalidMfaCode" },
      "Código inválido, já usado ou expirado. Aguarde o próximo código de 6 dígitos (30 s) e verifique se o relógio do aparelho está sincronizado.",
    ],
    [{ error: "unexpected" }, "Não foi possível confirmar o autenticador."],
    [null, "Não foi possível confirmar o autenticador."],
    [{ unexpected: true }, "Não foi possível confirmar o autenticador."],
  ])("announces an invalid verification response", async (body, message) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body)));
    await openSetup({ finishUrl });
    enterCode();
    expect((await screen.findByRole("alert")).textContent).toBe(message);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("shows a clear verification error if the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network outage")),
    );
    await openSetup({ finishUrl });
    enterCode();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Falha na conexão",
    );
  });

  it("guards a missing action URL", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await openSetup();
    enterCode();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Informe o código do autenticador.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("allows issuing initial recovery codes without resetting a verified factor", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ codes: ["issued-code-one"] }));
    vi.stubGlobal("fetch", fetch);
    render(
      <SetupMfa
        begin={vi.fn()}
        configured
        needsRecoveryCodes
        recoveryCodesUrl="/api/mfa/recovery-codes"
        reverifyHref="/verify-mfa?next=%2Fsetup-mfa"
        accountLink={<a href="#dashboard">Ir ao painel</a>}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Gerar códigos de recuperação" }),
    );
    expect((await screen.findByRole("status")).textContent).toContain(
      "1 código de recuperação gerado",
    );
    expect(screen.getByText("issued-code-one")).toBeDefined();
    expect(fetch).toHaveBeenCalledWith(
      "/api/mfa/recovery-codes",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("shows recovery-code errors with reverify link and handles network outages", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ error: "secondFactorRequired" }))
        .mockRejectedValueOnce(new Error("offline")),
    );
    render(
      <SetupMfa
        begin={vi.fn()}
        needsRecoveryCodes
        recoveryCodesUrl="/api/mfa/recovery-codes"
        reverifyHref="/verify-mfa?next=%2Fsetup-mfa"
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Gerar códigos de recuperação" }),
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Confirme o segundo fator",
    );
    expect(
      screen
        .getByRole("link", { name: "Confirmar segundo fator" })
        .getAttribute("href"),
    ).toBe("/verify-mfa?next=%2Fsetup-mfa");
    fireEvent.click(
      screen.getByRole("button", { name: "Gerar códigos de recuperação" }),
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Falha na conexão",
    );
  });
});
