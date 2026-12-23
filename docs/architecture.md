# Architecture

## What happens when you ask for work

1. The `ask` server action checks the input and the access code, then calls `startRun`.
2. `startRun` locks the workspace row, refuses if a run is already going, and creates the run. The page redirects to its log.
3. `executeRun` continues after the response is sent. It gives the runner a system prompt, the request and nine tools.
4. Each tool reads through a source, stores what it returned as evidence (`E1`, `E2`, ...) and writes a log event.
5. `save_diagnosis` and `save_dossier` check every claim against that evidence. A refused save tells the agent what to fix.
6. The log page asks for new events every 1.5 seconds. A replay plays the same rows back with the waiting removed.
7. A person decides. "Send back" starts a new run on the same dossier, with the earlier evidence carried over under the same references.

## Parts

| Part | Job | May depend on |
|---|---|---|
| `domain/` | verdicts, claim checks, picture rights, what a dossier contains | nothing but Zod |
| `sources/` | reading ads, products, photographs and web pages, each behind an interface | the network and the database |
| `agent/` | tools, evidence log, prompt, the two runners, the life of a run | domain, sources, store |
| `store.ts` | every query the pages need, for one workspace | the database, domain |
| `src/app`, `src/components` | pages, forms, the evidence board | store, domain |

The two runners share one interface, `AgentRunner`. The Claude Code runner serves the tools through an in-process MCP server. The API runner passes them to the SDK's tool runner. Tools do not know which one is calling.

## Data

`Workspace` owns everything. `Evidence` and `Diagnosis` point at their run and ad through a key that includes the workspace id, so the database itself refuses a row that mixes two brands.

`RunEvent` is append-only. A dossier version is replaced only by the run that wrote it; after that, a change makes a new version. `Decision` belongs to a version, so a decision always shows what was actually on the table.

## When things go wrong

| Situation | What happens |
|---|---|
| Two people start work at once | One run starts, the other person is told |
| Two people decide at once | The first decision counts, the second person is told and keeps their text |
| A source is busy | The tool reports it as an error, never as "nothing found", and the agent works on something else |
| The model connection is lost after the dossier was submitted | The dossier stays, and the log says the closing summary is missing |
| The model connection is lost earlier | The run fails with its reason. Saved verdicts stay |
| The server restarts during a run | The run is closed when the next one is started, 21 minutes after it began at the earliest |
