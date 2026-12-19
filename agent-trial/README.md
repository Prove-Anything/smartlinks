# The agent trial

Can an AI agent that has never seen this SDK write working code from its docs alone? This folder holds
the test: 24 everyday tasks, the rules the agents work under, and a script that scores a run. Run it
before a release that changes names, arguments or docs, and again before the 3.0 freeze.

It is not part of `npm test` and is not published with the package.

## What a run is

1. **Build the SDK you mean to test:** `npm run build`. The agents read `llms.txt`, `README.md` and
   `docs/`; the answers are checked against `dist/`.
2. **Make a run folder:** `agent-trial/runs/<date>-<version>/answers/`.
3. **Give fresh agents the tasks**, a few each (four agents with five tasks each works well). Each agent
   gets the brief below and nothing else: no source, no compiler, no earlier run.
4. **Score it once:** `node agent-trial/check.cjs agent-trial/runs/<run>`. No second attempts: the number
   that matters is how many answers type-check first time.
5. **Read the answers and the notes.** A passing answer can still call the wrong function, and the notes
   say where an agent had to guess. Write what you find in the run's `RESULT.md`.

## The brief for each agent

> You are writing TypeScript against the SmartLinks SDK, which you have not seen before. Your tasks are
> numbers N to M in `agent-trial/tasks.md`.
>
> - Read only `llms.txt`, `README.md` and files under `docs/`. Start at `llms.txt` and follow its reading
>   order. Do not open `src/`, `dist/`, `test/`, `scripts/`, `upgrade/`, `openapi.yaml` or another run.
> - Run nothing: no compiler, no node, no shell commands.
> - Write each answer to `agent-trial/runs/<run>/answers/taskNN.ts`, exporting exactly the functions the
>   task names. Import from `@proveanything/smartlinks`. Assume the SDK is already initialised.
> - Strict TypeScript. No `any`, no casts (`as`), no `@ts-ignore`.
> - Write `agent-trial/runs/<run>/answers/notes-<your group>.md`: for each task, the pages you read, the
>   call you chose, and everything you had to guess, found ambiguous, or found contradicted between pages.
>   The notes matter as much as the code.

## Reading the result

- **The score** is the last line of `check.cjs`: answers that type-check first time with no escapes.
- **Guesses** in the notes are the real findings. Each one is a line of documentation that is missing,
  wrong, or in the wrong place.
- **Limits to state with any result:** which model the agents ran on (a weaker one may do worse), that
  the tasks give each function's signature, and that 20 tasks touch only some of the namespaces. Nothing
  is run against a live API, so a passing answer is not proof the call does what the task asked.

## Changing the tasks

Keep them in plain words, with the function signatures to export and nothing about which SDK call to
use. Keep the old tasks when adding new ones, so runs can be compared.

## Runs

| Run | SDK | Score | What it found |
|---|---|---|---|
| [2026-12-16-alpha.15](runs/2026-12-16-alpha.15/RESULT.md) | 3.0.0-alpha.15 | 20 of 20 | The calls were all right; the notes found seven gaps in the docs and one naming question |
| [2026-12-18-alpha.17](runs/2026-12-18-alpha.17/RESULT.md) | 3.0.0-alpha.17 | 24 of 24 | Every admin call was written under `.admin` first time; the notes found five type questions and nine stale or missing doc lines |
