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
  let bits = "";
  for (const character of secret)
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

async function change(page: Page, temporary: string, password: string) {
  await expect(
    page.getByRole("heading", { name: "Trocar senha" }),
  ).toBeVisible();
  await page.getByLabel("Senha temporária").fill(temporary);
  await page.getByLabel("Nova senha", { exact: true }).fill(password);
  await page.getByLabel("Confirme a nova senha").fill(password);
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
}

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
      await change(page, initial, ADMIN_PASSWORD);
      await expect(page).toHaveURL("/setup-mfa");
      await page.getByLabel("Senha atual").fill(ADMIN_PASSWORD);
      await page
        .getByRole("button", { name: "Configurar autenticador" })
        .click();
      const setup = await page.locator("code.secret").innerText();
      const usedCode = totp(setup);
      await page.getByLabel("Código do autenticador").fill(usedCode);
      await page
        .getByRole("button", { name: "Confirmar configuração" })
        .click();
      await expect(page.getByText("Códigos de recuperação")).toBeVisible();
      const recoveryCode = await page
        .locator(".code-list code")
        .first()
        .innerText();
      await page.getByRole("link", { name: "Ir ao painel" }).click();
      await expect(page).toHaveURL("/admin");
      return { setup, recoveryCode, usedCode };
    });

  await test.step("provision the member and revoke an active session when resetting access", async () => {
    await page.getByLabel("Nome", { exact: true }).fill("Invited Person");
    await page.getByLabel("Nome de usuário").fill(MEMBER);
    await page.getByLabel("E-mail").fill("invited@example.test");
    await page.getByRole("button", { name: "Criar usuário" }).click();
    const first = await page.locator("code.secret").innerText();
    const member = await browser.newPage();
    await login(member, MEMBER, first);
    await expect(member).toHaveURL("/change-password");
    await change(member, first, MEMBER_PASSWORD);
    await expect(member).toHaveURL("/financial-workspace");
    await member.goto("/admin");
    await expect(member).toHaveURL("/financial-workspace");
    await page.reload();
    await page
      .getByRole("button", { name: "Redefinir senha de Invited Person" })
      .click();
    await expect(page.locator("code.secret")).toBeVisible();
    await member.reload();
    await expect(member).toHaveURL("/");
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

    const recovery = await browser.newPage();
    await recovery.goto("/recover-access");
    await recovery.getByLabel("Nome de usuário").fill(ADMIN);
    await recovery.getByLabel("Senha", { exact: true }).fill(ADMIN_PASSWORD);
    await recovery
      .getByLabel("Código de recuperação")
      .fill(factor.recoveryCode);
    await recovery
      .getByRole("button", { name: "Recuperar", exact: true })
      .click();
    await expect(recovery).toHaveURL("/");
    await other.reload();
    await expect(other).toHaveURL("/");
    await login(recovery, ADMIN, ADMIN_PASSWORD);
    await expect(recovery).toHaveURL("/setup-mfa");
    await other.close();
    await recovery.close();
  });
});

test("keeps the interface in Brazilian Portuguese on English routes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await page
    .getByRole("link", { name: "Recuperar acesso administrativo" })
    .click();
  await expect(page).toHaveURL("/recover-access");
  await expect(
    page.getByRole("heading", { name: "Recuperar acesso" }),
  ).toBeVisible();

  await page.goto("/recuperar");
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
});
