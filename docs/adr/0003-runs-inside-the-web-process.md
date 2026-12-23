# 3. Runs live inside the web process

**Problem.** A run takes minutes, much longer than a request.

**Options**

1. A queue and a separate worker.
2. Continue in the web process after the response, and keep all progress in Postgres.

**Choice.** Option 2. One brand has at most one run, and a demo has few brands. Progress is in the database, so closing the tab loses nothing, and the live view and the replay read the same rows.

**Costs.** A restart ends the run. A serverless host has to allow long functions; the page asks for 800 seconds, which is less than the 20 minutes a run may take, so a long-running Node server is the better home.

**Revisit** when runs overlap regularly or have to survive a deploy. `executeRun` takes a workspace and a run, so a worker can call it unchanged.
