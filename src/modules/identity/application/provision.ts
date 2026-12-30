import { IdentityError } from "./error";
import {
  accountDetails,
  DAY,
  normalizePassword,
  validPassword,
} from "../domain/policy";
import { freshAdministrator, type Access } from "./access";

type Details = NonNullable<ReturnType<typeof accountDetails>>;
type Temporary = { hash: string; expiresAt: Date };

export type AccountWriter = {
  create(details: Details, secret: Temporary, actor: Access): Promise<void>;
  reset(userId: string, secret: Temporary, actor: Access): Promise<void>;
  change(input: {
    actor: Access;
    current: string;
    replacement: string;
  }): Promise<boolean>;
};

type Ports = {
  writer: AccountWriter;
  now(): Date;
  temporaryPassword(): string;
  hash(password: string): Promise<string>;
  compromised(password: string): Promise<boolean>;
};

export class ProvisionAccounts {
  constructor(private readonly ports: Ports) {}

  async create(actor: Access, input: Parameters<typeof accountDetails>[0]) {
    const details = accountDetails(input);
    if (!details)
      throw new IdentityError(
        "Informe nome, e-mail e nome de usuário válidos.",
      );
    this.authorize(actor);
    const { password, secret } = await this.temporary();
    await this.ports.writer.create(details, secret, actor);
    return password;
  }

  async reset(actor: Access, userId: string) {
    this.authorize(actor);
    const { password, secret } = await this.temporary();
    await this.ports.writer.reset(userId, secret, actor);
    return password;
  }

  async change(actor: Access, current: string, replacement: string) {
    const password = normalizePassword(replacement);
    const previous = normalizePassword(current);
    if (!validPassword(previous))
      throw new IdentityError("Confira a senha atual.");
    if (!validPassword(password))
      throw new IdentityError("Use uma senha de 15 a 128 caracteres.");
    if (previous === password)
      throw new IdentityError("Escolha uma senha diferente da atual.");
    if (await this.ports.compromised(password)) {
      throw new IdentityError(
        "Essa senha consta em vazamentos conhecidos. Escolha outra.",
      );
    }
    const changed = await this.ports.writer.change({
      actor,
      current: previous,
      replacement: password,
    });
    if (!changed)
      throw new IdentityError(
        "Não foi possível trocar a senha. Confira a senha atual e a sessão.",
      );
  }

  private authorize(actor: Access) {
    if (!freshAdministrator(actor, this.ports.now())) {
      throw new IdentityError("Confirme o segundo fator para continuar.");
    }
  }

  private async temporary() {
    const password = this.ports.temporaryPassword();
    const hash = await this.ports.hash(password);
    return {
      password,
      secret: { hash, expiresAt: new Date(this.ports.now().getTime() + DAY) },
    };
  }
}
