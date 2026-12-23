# 1. Evidence belongs to the app, not to the model

**Problem.** A model can write a convincing sentence with a number or a quote that it never saw.

**Options**

1. Ask the model to add sources, and show them.
2. Ask a second model to check the first.
3. Store every tool result under a reference, accept claims only with references, and check the figures in code.

**Choice.** Option 3. `EvidenceLog` gives out the references. `findClaimProblems` refuses a claim that cites something not read in this run, or that states a figure its evidence does not contain. For web pages the app opens the address itself and looks for the exact words.

**Costs.** The check covers figures and quotes, not reasoning. "Clicks fell because people are bored" can cite the right numbers and still be wrong. Small whole numbers and years are skipped, because they are usually dates or counts. The board exists so that a person can judge the rest.

**Revisit** if reviewers often turn down ideas because the reasoning does not follow from the evidence.
