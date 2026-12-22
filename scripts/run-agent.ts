// Runs the agent from the terminal: npm run agent -- allbirds "Which ads are worn out?"
import "dotenv/config";
import { db } from "../src/lib/db";
import { executeRun, startRun } from "../src/modules/creative/agent/run";
import { findWorkspace, workspaceStore } from "../src/modules/creative/store";

const [slug, instruction] = process.argv.slice(2);
if (!slug || !instruction) throw new Error('Usage: npm run agent -- <workspace> "<request>"');
const workspace = await findWorkspace(slug);
if (!workspace) throw new Error(`There is no workspace called ${slug}.`);

const result = await startRun(workspace, { instruction, revisesDossierId: null });
if (result.status !== "started") throw new Error(`Could not start: ${result.status}`);

let seen = 0;
const store = workspaceStore(workspace.id);
const print = async () => {
  for (const { seq, data } of await store.listRunEvents(result.run.id, seen)) {
    seen = seq;
    if (data.type === "note") console.log(`\n${data.text}`);
    if (data.type === "web_search") console.log(`  web: ${data.query}`);
    if (data.type === "tool") console.log(`  ${data.failed ? "x" : "-"} ${data.label}: ${data.outcome} ${data.refs.join(",")}`);
  }
};
const timer = setInterval(() => void print(), 1500);
await executeRun(workspace, result.run);
clearInterval(timer);
await print();
const finished = await store.findRun(result.run.id);
console.log(`\n${finished?.status} ${finished?.error ?? ""}`);
await db.$disconnect();
