import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { database } from "@/shared/infrastructure/database";
import { seedAdministrator } from "@/modules/identity/infrastructure/operator";

const ADMIN = "primaryoperator";
const MEMBER = "invitedperson";
const ADMIN_PASSWORD = "Administrative passphrase with 42 columns!";
const MEMBER_PASSWORD = "Another long passphrase for the test workspace.";
const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function totp(secret: string, time = Date.now()) {
  const normalized = secret.replace(/\s+/g, "").toUpperCase();
  let bits = "";
  for (const character of normalized)
    bits += BASE32.indexOf(character).toString(2).padStart(5, "0");
  const bytes = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(time / 30_000)));
  const digest = createHmac("sha1", bytes).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String(
    (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000,
  ).padStart(6, "0");
}

async function login(page: Page, username: string, password: string) {
  await page.goto("/");
  await page.getByLabel("Nome de usuário").fill(username);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function changeTemporary(page: Page, password: string) {
  await expect(
    page.getByRole("heading", { name: "Definir nova senha" }),
  ).toBeVisible();
  await expect(page.getByLabel("Senha temporária")).toHaveCount(0);
  await page.getByLabel("Nova senha", { exact: true }).fill(password);
  await page
    .getByLabel("Confirme a nova senha", { exact: true })
    .fill(password);
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
}

const ALLOWED_TEST_HOSTS = new Set([
  "db-test",
  "127.0.0.1",
  "localhost",
  "postgres",
]);

function assertTestDatabase() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Run the E2E suite against its disposable test database.");
  }
  const parsed = new URL(databaseUrl);
  if (
    !ALLOWED_TEST_HOSTS.has(parsed.hostname) ||
    !/^\/test_e2e_[a-f0-9]+$/.test(parsed.pathname)
  ) {
    throw new Error(
      "Run the E2E suite against a dedicated test_e2e_<hex> database on a local test server.",
    );
  }
}

test.beforeAll(() => {
  assertTestDatabase();
});
test.afterAll(async () => database().$disconnect());

test("enforces account roles, first access, MFA and reset revocation", async ({
  page,
  browser,
}) => {
  await database().user.deleteMany();
  await database().attempt.deleteMany();
  const initial = await seedAdministrator({
    name: "Operator",
    username: ADMIN,
    email: "operator@example.test",
  });
  if (!initial) throw new Error("Missing test admin");
  await expect(
    seedAdministrator({
      name: "Operator",
      username: ADMIN,
      email: "operator@example.test",
    }),
  ).resolves.toBeNull();

  const factor =
    await test.step("guard the panel until the administrator changes password and verifies TOTP", async () => {
      await login(page, ADMIN, initial);
      await expect(page).toHaveURL("/change-password");
      await page.goto("/admin");
      await expect(page).toHaveURL("/change-password");
      await changeTemporary(page, ADMIN_PASSWORD);
      await expect(page).toHaveURL("/setup-mfa");
      await page
        .getByLabel("Senha atual", { exact: true })
        .fill(ADMIN_PASSWORD);
      await page
        .getByRole("button", { name: "Configurar autenticador" })
        .click();
      const setup = await page.locator("code.secret").innerText();
      const usedCode = totp(setup);
      await page.getByLabel("Código do autenticador").fill(usedCode);
      await page
        .getByRole("button", { name: "Confirmar configuração" })
        .click();
      await expect(
        page.getByRole("heading", {
          name: "Códigos de recuperação",
          exact: true,
        }),
      ).toBeVisible();
      const recoveryCode = await page
        .locator(".code-list code")
        .first()
        .innerText();
      await page
        .getByRole("checkbox", {
          name: "Confirmo que salvei meus códigos de recuperação em local seguro.",
        })
        .check();
      await page.getByRole("link", { name: "Ir ao painel" }).click();
      await expect(page).toHaveURL("/admin");
      return { setup, recoveryCode, usedCode };
    });

  await test.step("provision the member, enforce MFA setup with recovery codes, and handle password and MFA resets", async () => {
    await page.getByLabel("Nome", { exact: true }).fill("Invited Person");
    await page.getByLabel("Nome de usuário").fill(MEMBER);
    await page.getByLabel("E-mail").fill("invited@example.test");
    await page.getByRole("button", { name: "Criar usuário" }).click();
    const first = await page.locator("code.secret").innerText();
    const member = await browser.newPage();
    await login(member, MEMBER, first);
    await expect(member).toHaveURL("/change-password");
    await changeTemporary(member, MEMBER_PASSWORD);
    await expect(member).toHaveURL("/setup-mfa");
    await member.goto("/financial-workspace");
    await expect(member).toHaveURL("/setup-mfa");
    await member
      .getByLabel("Senha atual", { exact: true })
      .fill(MEMBER_PASSWORD);
    await member
      .getByRole("button", { name: "Configurar autenticador" })
      .click();
    const memberSecret = await member.locator("code.secret").innerText();
    const memberCode = totp(memberSecret);
    await member.getByLabel("Código do autenticador").fill(memberCode);
    await member
      .getByRole("button", { name: "Confirmar configuração" })
      .click();
    await expect(
      member.getByRole("heading", {
        name: "Códigos de recuperação",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      member.getByRole("button", { name: "Copiar todos" }),
    ).toBeVisible();
    await expect(
      member.getByRole("button", { name: "Baixar .txt" }),
    ).toBeVisible();
    await member
      .getByRole("checkbox", {
        name: "Confirmo que salvei meus códigos de recuperação em local seguro.",
      })
      .check();
    await member
      .getByRole("link", { name: "Ir para a área financeira" })
      .click();
    await expect(member).toHaveURL("/financial-workspace");
    await member.goto("/admin");
    await expect(member).toHaveURL("/financial-workspace");

    await member.getByRole("button", { name: "Gerenciar códigos" }).click();
    await member.getByRole("button", { name: "Gerar novos códigos" }).click();
    await member
      .getByRole("button", { name: "Sim, gerar novos códigos" })
      .click();
    await expect(member.locator(".code-list code")).toHaveCount(8);
    await expect(
      member.getByRole("button", { name: "Copiar todos" }),
    ).toBeVisible();
    await expect(
      member.getByRole("button", { name: "Baixar .txt" }),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByText("Ativo", { exact: true })).toBeVisible();
    await expect(page.getByText("Segundo fator ativo")).toBeVisible();
    await page
      .getByRole("button", { name: "Redefinir senha de Invited Person" })
      .click();
    await page.getByRole("button", { name: "Sim, redefinir senha" }).click();
    const memberRow = page.locator("li", { hasText: "Invited Person" });
    await expect(memberRow.locator("code.secret")).toHaveCount(1);
    const resetTemp = await memberRow
      .locator("code.secret")
      .first()
      .innerText();
    await expect(page.getByText("Senha temporária pendente")).toBeVisible();
    await expect(page.getByText("Segundo fator ativo")).toBeVisible();
    await member.reload();
    await expect(member).toHaveURL("/");

    await login(member, MEMBER, resetTemp);
    await expect(member).toHaveURL("/verify-mfa");

    await page
      .getByRole("button", {
        name: "Redefinir segundo fator de Invited Person",
      })
      .click();
    await page
      .getByRole("button", { name: "Sim, redefinir segundo fator" })
      .click();
    await expect(
      memberRow.getByText(/Segundo fator removido e nova senha temporária/),
    ).toBeVisible();
    await expect(memberRow.locator("code.secret")).toHaveCount(1);
    const mfaResetTemp = await memberRow
      .locator("code.secret")
      .first()
      .innerText();
    await expect(page.getByText("Segundo fator pendente")).toBeVisible();

    await login(member, MEMBER, mfaResetTemp);
    await expect(member).toHaveURL("/change-password");
    await changeTemporary(member, MEMBER_PASSWORD);
    await expect(member).toHaveURL("/setup-mfa");
    await member.close();
  });

  await test.step("challenge a new browser and recover the factor with a single-use code", async () => {
    const other = await browser.newPage();
    await login(other, ADMIN, ADMIN_PASSWORD);
    await expect(other).toHaveURL("/verify-mfa");
    const now = Date.now();
    const currentCode = totp(factor.setup, now);
    const code =
      currentCode === factor.usedCode
        ? totp(factor.setup, now - 30_000)
        : currentCode;
    await other.getByLabel("Código do autenticador").fill(code);
    await other.getByRole("button", { name: "Confirmar", exact: true }).click();
    await expect(other).toHaveURL("/admin");
    await other.goto("/financial-workspace");
    await expect(other).toHaveURL("/admin");

    await other.getByRole("button", { name: "Gerar novos códigos" }).click();
    await other
      .getByRole("button", { name: "Sim, gerar novos códigos" })
      .click();
    await expect(other.locator(".code-list code")).toHaveCount(8);
    const regeneratedCode = await other
      .locator(".code-list code")
      .first()
      .innerText();

    const recovery = await browser.newPage();
    await recovery.goto("/recover-access");
    await recovery.getByLabel("Nome de usuário").fill(ADMIN);
    await recovery.getByLabel("Senha", { exact: true }).fill(ADMIN_PASSWORD);
    await recovery.getByLabel("Código de recuperação").fill(regeneratedCode);
    await recovery
      .getByRole("button", { name: "Recuperar e reconfigurar autenticador" })
      .click();
    await expect(recovery).toHaveURL("/setup-mfa");
    await recovery.goto("/admin");
    await expect(recovery).toHaveURL("/setup-mfa");
    await recovery.goto("/change-password");
    await expect(recovery).toHaveURL("/setup-mfa");
    await other.reload();
    await expect(other).toHaveURL("/");
    await login(other, ADMIN, ADMIN_PASSWORD);
    await expect(other).toHaveURL("/verify-mfa");
    await recovery
      .getByLabel("Senha atual", { exact: true })
      .fill(ADMIN_PASSWORD);
    await recovery
      .getByRole("button", { name: "Configurar autenticador" })
      .click();
    await expect(
      recovery.getByRole("img", {
        name: /QR code de configuração do autenticador/,
      }),
    ).toBeVisible();
    await other.close();
    await recovery.close();
  });
});

test("keeps the interface in Brazilian Portuguese on English routes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page.getByRole("link", { name: "Recuperar segundo fator" }).click();
  await expect(page).toHaveURL("/recover-access");
  await expect(
    page.getByRole("heading", { name: "Recuperar segundo fator" }),
  ).toBeVisible();

  await page.goto("/recuperar");
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
});
