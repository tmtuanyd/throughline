# 2. Two ways to run the same agent

**Problem.** While building, runs should use the developer's Claude Code login. A deployed app needs the Claude API. The tools and rules must be the same in both.

**Options**

1. Only the API. Every trial run needs a key and is billed.
2. Only the Claude Agent SDK. That ties a deployed app to a coding tool's process and login.
3. One interface with two runners.

**Choice.** Option 3. A runner receives the prompt, the tools and two callbacks, `execute` and `record`. Validation, logging and error handling live in those callbacks, so a runner is only a loop.

**Costs.** Two integrations to keep up to date. The API runner has only been tested against a scripted server, so its first real run may show problems the tests did not.

**Revisit** once the API runner has been used for real. If nobody needs the local one by then, remove it.
