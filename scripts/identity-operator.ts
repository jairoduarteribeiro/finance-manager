import { database } from "../src/shared/infrastructure/database";
import { pruneSecurityData } from "../src/modules/identity/infrastructure/attempts";
import {
  recoverAdministrator,
  seedAdministrator,
} from "../src/modules/identity/infrastructure/operator";

const COMMAND_OFFSET = 2;
const [command, username, email, name] = process.argv.slice(COMMAND_OFFSET);
const directUrl = process.env.DATABASE_URL_UNPOOLED;
if (!directUrl) throw new Error("Configure DATABASE_URL_UNPOOLED.");
process.env.DATABASE_URL = directUrl;

function seedFromArguments() {
  if (!username || !email || !name)
    throw new Error("Provide username, email and name.");
  return seedAdministrator({ username, email, name });
}

async function execute() {
  if (command === "prune") return pruneSecurityData();
  if (!process.stdout.isTTY)
    throw new Error(
      "Execute em um terminal privado para exibir a senha temporária.",
    );
  if (command === "seed") return seedFromArguments();
  if (command === "recover-password") return recoverAdministrator(false);
  if (command === "recover-mfa") return recoverAdministrator(true);
  throw new Error(
    "Comando inválido. Use seed <username> <email> <nome>, recover-password ou recover-mfa.",
  );
}

try {
  const password = await execute();
  if (password)
    process.stdout.write(`Senha temporária (24 horas): ${password}\n`);
  if (password === null) process.stdout.write("O administrador já existe.\n");
} catch {
  process.stderr.write(
    "A operação não foi concluída. Verifique o comando, os dados e a conexão de operação.\n",
  );
  process.exitCode = 1;
} finally {
  await database().$disconnect();
}
