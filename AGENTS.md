## For agents working here

Codex: at the start of a session, run `git omni arrive --agent codex` once. It prints what changed in this repo since you last looked, or nothing if nothing did. If the command fails, carry on.

## US session context

Read `HANDOFF.md` first when it exists. Then read `PLAN.md`, `STATUS.md`, `.context/memory.md`, and `docs/decisions.md`. Use [.context/project-map.md](.context/project-map.md) to find entry points. Check dated handoffs against the current Git state and code.

## Workflow

1. **Record every decision.** When you choose between options (design, data model, library, scope), add an entry to `docs/decisions.md`: date, the decision, why, and what was rejected. Never rewrite an old entry: add a new one that replaces it. This keeps later changes cheap.
2. **Hand over clean code, tests and docs.** Before you report work as done: `npm run typecheck` and `npm test` pass, new logic has a test, no dead code or debug output is left, and the docs your change affects (README, STATUS.md, `.context/memory.md`, `docs/`) are up to date.
3. **`.projectmem/` is local tool data, not in git.** If it records something useful (a gotcha or a decision), copy it into `.context/memory.md`.

When you commit, end the message with these two trailer lines, together in its last paragraph, so the next agent knows who changed what and why:

    Agent: <your tool, and your role if you have one>
    Why: <the reason for the change, in one line>

## To-do list

This project's shared to-do list is `TODO.md`, one task per line as `- [ ] task`. When you finish a task on it, tick it as `- [x]`. Add work you find but won't do now. Commit the list with the change it belongs to.

## Sending work to the owner's PC

To hand a task to an agent on the owner's PC, push a branch named `omni/orders/<short-id>` to origin. If your git access only lets you push `claude/*` branches, push one of those instead. The branch's newest commit adds `order.md`, saying what to do and how, and ends its message with:

    Omni-To: Claude Code
    Omni-Status: open

Use `Omni-To: Codex` for Codex. To ask a read-only question about another of the owner's projects, also add `Omni-Ask: <that project's folder name>`. Commit any code the order needs on the same branch. The owner approves the order on their PC. The result comes back on the same branch as `report.md`, in a commit with `Omni-Status: done`.
