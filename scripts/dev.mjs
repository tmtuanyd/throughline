// Starts Postgres, applies migrations, seeds an empty database, then runs the given command (default: next dev).
import "dotenv/config";
import { spawn, spawnSync } from "node:child_process";
import { startPostgres } from "./postgres.mjs";

const server = await startPostgres(process.env.DATABASE_URL);
const stop = async (code) => {
  await server?.stop();
  process.exit(code);
};

const run = (command) => spawnSync(command, { shell: true, stdio: "inherit" }).status ?? 1;
if (run("npx prisma migrate deploy") !== 0 || run("npx tsx prisma/seed.ts --if-empty") !== 0) await stop(1);

const command = process.argv.slice(2).join(" ") || "npx next dev";
const child = spawn(command, { shell: true, stdio: "inherit" });
child.on("exit", (code) => stop(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
