# Throughline

An AI creative strategist for online brands. It reads an ad account, works out which ads are tired and which are failing for another reason, researches customers and rivals on the web, and argues for what to make next. Every claim leads back to its proof. A person approves the idea, sends it back or turns it down, and the strategist reads that reason before its next one.

**[Open the live demo](https://throughline-gray-one.vercel.app)**. It replays real runs and is read-only.

[![Home page](docs/home.jpg)](https://throughline-gray-one.vercel.app)

**This is a software demo.** It is not affiliated with Allbirds or Fellow. Their product names, descriptions and prices come from their public stores and belong to them. The ads, results and account notes are made up, and labelled that way on every page. The ad pictures are original drawings that show a kind of product, not the brand's design. Web quotes and reference photographs are real and link to their source.

## Run it yourself

You need Node 22 or later. Postgres is included.

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000. The demo starts with work the agent did in real runs, so you can read the dossiers and replay the runs without an AI account.

A five-minute tour:

1. **Allbirds account.** Six ads, each marked with a verdict. AB-01 is worn out. AB-02 is not: people still click, but the shoe is sold out.
2. **AB-01.** The figures behind the verdict, and the explanation that was ruled out.
3. **"The empty bench".** Pick a claim and follow the line to its evidence. The figures it uses are highlighted there.
4. **Version 1 of the same dossier.** It was sent back with a reason. Compare how the idea changed.
5. **"See how the strategist got here".** Replay the run, including quotes that were refused because the page did not contain them.

![An account](docs/account.jpg)

## Who runs the agent

Set `AGENT_RUNNER` in `.env`.

| Value | Uses | For |
|---|---|---|
| `claude-code` | your Claude Code login | your own machine |
| `anthropic` | the Claude API, with `ANTHROPIC_API_KEY` | a deployed app |
| `off` | nothing | a demo that only replays |

A full run takes several minutes and counts toward the limits of the account you use.

In production anyone can read, but starting work and deciding on a dossier need the `ACCESS_CODE`, entered at `/unlock`.

The live demo runs on Vercel with a Neon database and `AGENT_RUNNER=off`. To host your own copy, set `DATABASE_URL`, `AGENT_RUNNER` and `ACCESS_CODE`, then run `npx prisma migrate deploy` and `npx tsx prisma/seed.ts --if-empty` once against the new database.

## How it works

![Claims and their evidence](docs/case.jpg)

- **The agent chooses its own path.** It has nine tools, such as reading an ad's results, looking at the picture, searching the store, saving a web quote and submitting a dossier. No step order is coded.
- **Evidence is recorded by the app, not by the model.** Everything a tool returns gets a reference. A claim is refused if it cites something the agent never read, or states a figure its evidence does not show.
- **Web quotes are checked.** The app opens the page and looks for the exact words. A quote that is not there is refused. If the page cannot be opened, the quote is marked as unconfirmed.
- **Too little data is an answer.** An ad needs 17 days before its weeks can be compared. Until then the only verdict allowed is "too early to say".
- **Picture rights are read from the licence.** An unknown licence means "reference only".
- **Brands are kept apart.** All reads and writes go through one store per workspace, and database keys tie runs, evidence and diagnoses to the same workspace.

```
src/modules/creative/
  domain/    rules with no database or network: verdicts, claims, rights, dossiers
  sources/   adapters for ads, catalogue, photographs and web pages
  agent/     tools, evidence log, prompt, the two runners
  store.ts   every query, scoped to one workspace
src/app/     pages and server actions
```

More detail: [architecture](docs/architecture.md) and the [decisions behind it](docs/adr).

To connect a real ad platform, implement the `AdAccountSource` port in `sources/types.ts`. Nothing in `domain` or `agent` has to change.

![Layouts for each channel](docs/channels.jpg)

## Commands

| Command | Does |
|---|---|
| `npm run dev` | starts Postgres, applies migrations, loads the demo, runs the app |
| `npm test` | runs the tests. Needs `npm run dev` in another terminal |
| `npm run agent -- allbirds "your question"` | runs the agent from the terminal. Needs `npm run dev` |
| `npm run import-store -- https://a-store.com` | adds a Shopify store's catalogue as a new brand. Refuses stores whose robots.txt sets terms for agents |
| `npm run record` | saves finished work into `prisma/fixtures`, so a fresh copy starts with it |

## Known limits

- There is no connection to a real ad platform yet.
- It writes the brief and the copy. It does not generate or publish images.
- The Claude API runner was tested against a scripted server, not the real API. The recorded runs used the Claude Code runner.
- A run lives inside the server process. If the server restarts, the run stops, and the brand accepts new work again about 20 minutes later.
- The quote checker refuses private network addresses, but looks a name up once to check it and again to fetch it. Put it behind an egress proxy before opening it to untrusted users.
- The recorded runs looked at earlier versions of the ad pictures. The drawings keep the same words, colours and layout.
- Stock and prices are those of the US market on the import date.

## Credits and licence

The code and the ad drawings are under the [MIT licence](LICENSE). Brand names and product descriptions belong to their owners.

The screenshots show two photographs from Wikimedia Commons: "Renaissance gallery, Indianapolis Museum of Art" by Daderot (public domain) and "Fatigue at the British Museum, 13th July 2011" by Jeremy Weate ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped). In the app, every photograph is shown with its author, licence and source.
