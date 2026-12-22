import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { connect } from "node:net";

const DATA_DIR = ".data/postgres";

const isListening = (port) =>
  new Promise((resolve) => {
    const socket = connect({ port, host: "localhost" });
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });

/** Starts the embedded Postgres that DATABASE_URL points at. Returns null when something already answers there. */
export async function startPostgres(databaseUrl) {
  const url = new URL(databaseUrl);
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) return null;
  const port = Number(url.port || 5432);
  if (await isListening(port)) return null;

  const isNew = !existsSync(`${DATA_DIR}/PG_VERSION`);
  const server = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: url.username,
    password: url.password,
    port,
    persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  if (isNew) await server.initialise();
  await server.start();
  if (isNew) await server.createDatabase(url.pathname.slice(1));
  return server;
}
