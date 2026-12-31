import { IdentityError } from "./error";
import {
  accountDetails,
  DAY,
  normalizePassword,
  validPassword,
} from "../domain/policy";
import { freshAdministrator, type SessionAccess } from "./access";

type Details = NonNullable<ReturnType<typeof accountDetails>>;
type Temporary = { hash: string; expiresAt: Date };

export type AccountWriter = {
  create(
    details: Details,
    secret: Temporary,
    actor: SessionAccess,
  ): Promise<void>;
  reset(userId: string, secret: Temporary, actor: SessionAccess): Promise<void>;
  change(input: {
    actor: SessionAccess;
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

  async create(
    actor: SessionAccess,
    input: Parameters<typeof accountDetails>[0],
  ) {
    const details = accountDetails(input);
    if (!details) throw new IdentityError("invalidAccountDetails");
    this.authorize(actor);
    const { password, secret } = await this.temporary();
    await this.ports.writer.create(details, secret, actor);
    return password;
  }

  async reset(actor: SessionAccess, userId: string) {
    this.authorize(actor);
    const { password, secret } = await this.temporary();
    await this.ports.writer.reset(userId, secret, actor);
    return password;
  }

  async change(actor: SessionAccess, current: string, replacement: string) {
    if (this.needsFreshFactor(actor)) {
      throw new IdentityError("secondFactorRequired");
    }
    const password = normalizePassword(replacement);
    const previous = normalizePassword(current);
    if (!validPassword(previous))
      throw new IdentityError("invalidCurrentPassword");
    if (!validPassword(password))
      throw new IdentityError("invalidPasswordLength");
    if (previous === password) throw new IdentityError("passwordUnchanged");
    if (await this.ports.compromised(password)) {
      throw new IdentityError("compromisedPassword");
    }
    const changed = await this.ports.writer.change({
      actor,
      current: previous,
      replacement: password,
    });
    if (!changed) throw new IdentityError("passwordChangeFailed");
  }

  private needsFreshFactor(actor: SessionAccess) {
    return (
      actor.accessProfile === "admin" &&
      !actor.temporaryPasswordUntil &&
      !freshAdministrator(actor, this.ports.now())
    );
  }

  private authorize(actor: SessionAccess) {
    if (!freshAdministrator(actor, this.ports.now())) {
      throw new IdentityError("secondFactorRequired");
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
