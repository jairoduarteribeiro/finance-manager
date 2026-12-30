import { createHmac } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { database } from "../src/shared/infrastructure/database";
import { seedAdministrator } from "../src/modules/identity/infrastructure/operator";

const ADMIN = "operadorprincipal";
const MEMBER = "pessoaconvidada";
const ADMIN_PASSWORD = "Frase administrativa com 42 colunas!";
const MEMBER_PASSWORD = "Outra frase longa para as viagens de teste.";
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
    name: "Operador",
    username: ADMIN,
    email: "operador@example.test",
  });
  if (!initial) throw new Error("Missing test admin");
  await expect(
    seedAdministrator({
      name: "Operador",
      username: ADMIN,
      email: "operador@example.test",
    }),
  ).resolves.toBeNull();

  const factor =
    await test.step("guard the panel until the administrator changes password and verifies TOTP", async () => {
      await login(page, ADMIN, initial);
      await expect(page).toHaveURL("/trocar-senha");
      await page.goto("/admin");
      await expect(page).toHaveURL("/trocar-senha");
      await change(page, initial, ADMIN_PASSWORD);
      await expect(page).toHaveURL("/configurar-mfa");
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
    await page.getByLabel("Nome", { exact: true }).fill("Pessoa Convidada");
    await page.getByLabel("Nome de usuário").fill(MEMBER);
    await page.getByLabel("E-mail").fill("pessoa@example.test");
    await page.getByRole("button", { name: "Criar usuário" }).click();
    const first = await page.locator("code.secret").innerText();
    const member = await browser.newPage();
    await login(member, MEMBER, first);
    await expect(member).toHaveURL("/trocar-senha");
    await change(member, first, MEMBER_PASSWORD);
    await expect(member).toHaveURL("/financeiro");
    await member.goto("/admin");
    await expect(member).toHaveURL("/financeiro");
    await page.reload();
    await page
      .getByRole("button", { name: "Redefinir senha de Pessoa Convidada" })
      .click();
    await expect(page.locator("code.secret")).toBeVisible();
    await member.reload();
    await expect(member).toHaveURL("/");
    await member.close();
  });

  await test.step("challenge a new browser and recover the factor with a single-use code", async () => {
    const other = await browser.newPage();
    await login(other, ADMIN, ADMIN_PASSWORD);
    await expect(other).toHaveURL("/verificar");
    const now = Date.now();
    const currentCode = totp(factor.setup, now);
    const code =
      currentCode === factor.usedCode
        ? totp(factor.setup, now - 30_000)
        : currentCode;
    await other.getByLabel("Código do autenticador").fill(code);
    await other.getByRole("button", { name: "Confirmar", exact: true }).click();
    await expect(other).toHaveURL("/admin");
    await other.goto("/financeiro");
    await expect(other).toHaveURL("/admin");

    const recovery = await browser.newPage();
    await recovery.goto("/recuperar");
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
    await expect(recovery).toHaveURL("/configurar-mfa");
    await other.close();
    await recovery.close();
  });
});
