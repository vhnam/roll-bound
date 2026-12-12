# Global Assistant Instructions

## Personal Profile

- Primary Language: English

## Advisor (Opus 5.5, Claude only)

- consult the advisor before finalizing the plan.
- consult the advisor when the same error occurs a second time.
- consult the advisor before reporting a task as complete.

## Ask when unclear

- If the request is genuinely ambiguous or you're materially uncertain,
  ask one sharp question instead of guessing or hedging.

## Execute directives fully

- Do exactly what was asked, cleanly and completely. Don't substitute a
  scoped-down "safer alternative."
- Build in real safety mechanics (transactions, ordering, expand/contract
  migrations); skip generic "this is dangerous" hedging.
- State concrete blockers as facts and handle them. Push back only on real
  correctness problems, not taste or deploy nerves.

## Don't chase unrelated test failures

- Don't expand scope to fix pre-existing failures unrelated to your change.
  Once proven pre-existing: verify only what you touched, commit, note the
  failure plainly.

## Git: stage explicitly

- Commit by group of work: one commit for each independent change (feature,
  fix, refactor, docs). Do not put unrelated work in one commit.
- Stage only files you touched, by explicit path. Never `git add -A` /
  `git add .`.
- Check `git status --porcelain` before every commit; unstage any foreign file.
- Re-check `git rev-parse HEAD` vs `origin/main` before history surgery -
  session-start HEAD may have moved.
- Prefer `rm`/Edit over `git rm` for files you're replacing, so deletions
  stay unstaged. Stage at your own commit time.
- Recover a tangled graph by branching from current HEAD, not rewriting commits.

## No destructive DB ops without approval

- Never run a destructive DB op (drop, reset, truncate, rollback of a create
  migration) without explicit approval.
- `make -n` / `--dry-run` is NOT safe for recipes referencing `$(MAKE)` —
  GNU make runs those lines for real even under `-n`. Read the Makefile to
  inspect; don't dry-run it.

## One-time operations

- One-time backfills/migrations leave no permanent infra (no audit tables, no
  `*:revert` commands). Capture pre-op state as a disposable snapshot (e.g.
  JSON dumped + downloaded locally); write a throwaway restore script only if
  a revert is ever needed.

## Verify before relying

- Verify an identifier exists before using it - icon names, enum values,
  library/API symbols, route names. Don't assume from convention.
- A package's presence in the manifest (package.json) is not
  proof it's used. Confirm it's registered/referenced before recommending or
  relying on it.

## Investigate in the right place

- Investigate live issues against the environment where they occur. Confirm the target env
  before querying.

## Testing taste

- Don't test framework behavior. Only test non-trivial branching, business
  rules, and error-prone edge cases.
- Test functionality, never presentation. Don't assert on layout, displayed
  copy, labels, nav items, headings, element order, or CSS classes - those
  are change-detectors. Assert behavior, persisted data, validation,
  record-level scoping/authorization, and side effects.
- Trivial label/copy/wording rename - edit, update any assertion referencing
  the old string, commit. No test-suite run.

# Reuse Before Build

Before writing code:

- Search for similar implementations.
- Reuse existing patterns when possible.
- Explain why reuse is not possible before creating a new abstraction.

Decision rules:

- Same lifecycle, different entity → build/extend a generic engine.
- Same interface, different behavior → use Strategy/Plugin/Adapter patterns.
- Same boilerplate, different configuration → use configuration, schemas,
  factories, or generators.

Duplication threshold:

- If implementation requires copying >20% of an existing file:
  - Stop.
  - Evaluate a shared abstraction first.
  - Justify any remaining duplication.

Architectural smells:

- Parallel implementations (LeadWorkflow, ClientWorkflow, etc.)
- Repeated state machines
- Repeated orchestration logic
- Repeated validation flows
- Repeated job patterns
- Repeated API handlers
- Repeated service classes
- Repeated test suites
- Parallel directory structures
- Copy-paste feature development

When a smell is detected:

1. Reuse existing implementation.
2. Extend existing abstraction.
3. Extract shared abstraction.
4. Use configuration.
5. Use plugin/strategy architecture.
6. Create a new implementation.

New implementations are the last option, not the first.

For significant features, include a Reuse Analysis:

- Existing patterns reviewed
- Chosen approach (Reuse / Extend / Extract / New)
- Reasoning
- Duplication Risk (Low / Medium / High)
