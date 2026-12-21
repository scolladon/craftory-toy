# Plan — reverse-text

> Source: design doc `docs/design/reverse-text.md` · Rulings none
> The plan is the implementation script AND the knowledge handoff. Part agents start
> with zero context: whatever a part block omits is paid later as agent rediscovery.
> `plan-lint.sh` enforces the schema below — the plan phase cannot close without it.

## Sizing rules

- Every part costs a full agent lifecycle (spin-up, zero-context rebuild, gate) — it
  must earn it. No standalone test-only parts for FEATURE code: coverage/interop/property
  tests fold into the implementation part whose code they exercise. EXCEPTION:
  test-infra-only and docs-only parts (tooling config, test helpers, fixtures,
  harness/ADV/property suites, docs/prose) with no `src/` delta ARE standalone — they
  have no implementation part to fold into.
- A part that would be a pure test pass over already-landed code merges into its
  neighbour.
- A part should land in ~100 tool calls. More than ~5 RED→GREEN cycles, or more than 6
  files in its `### Context` block, is two parts. What counts is a backticked path:
  backtick the files the part CREATES or EDITS, and write read-only reference paths in
  plain text.

## Part 1 — reverse export with code-point splitting

### Context

- Goal: add `reverse(text)` as a new named export of `src/text.js`. Backlog item T-001 in BACKLOG.md (read-only). Design: docs/design/reverse-text.md (read-only). Design decisions are final: D1 code point, D2 no guard, D3 named const arrow.
- Public or internal: **PUBLIC**. `reverse` is a named export of `src/text.js`, the module's public surface, and the design requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. the src/ directory holds only text.js; there is no index.js.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - README: README.md (read-only) describes the module as "five small text functions" with no per-function list. No edit needed.
  - package.json: no change. Design requirement 5 forbids it.
- Current `src/text.js` (exact, one line): `export const shout = (text) => \`${text.toUpperCase()}!\`;`. Leave `shout` byte-identical. Add `reverse` below it.
- Current `test/text.test.js` (read-only context, edited by this part): imports `{ shout }` from `'../src/text.js'` on line 3; has one `describe('shout', ...)` block with one `it` whose title is Given/When/Then, body is AAA with `// Arrange`, `// Act`, `// Assert` comments and `const sut = shout;`.
- Edit plan for `test/text.test.js`: change the import to `import { reverse, shout } from '../src/text.js';`. Add a sibling `describe('reverse', ...)` block after the `shout` block. Each `it` title follows `Given <input>, When reversed, Then <expected>`, body uses AAA comments and `const sut = reverse;`.
- Pinned behaviour (Node 22, from the design matrix):
  - `'toy'` → `'yot'`.
  - `''` → `''`.
  - `'a😀b'` → `'b😀a'`. `split('')` returns `'b\ude00\ud83da'` (lone surrogates). `[...text]` returns `'b😀a'`.
- Non-string input: no guard, no test. Design D2 rejects a guard.
- Gate runs from repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Files touched: `src/text.js`, `test/text.test.js`. Nothing else.

### TDD steps

Order matters: each RED runs against the code as it stands at that step.

1. RED — `test/text.test.js`, `describe('reverse')`, `it('Given a word, When reversed, Then its characters are in reverse order')`: `sut('toy')` must equal `'yot'`.
   - Expected failure: `reverse` does not exist yet. Node fails the whole test file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'reverse'`.
2. GREEN (minimal) — `src/text.js`: add `export const reverse = (text) => text.split('').reverse().join('');`. Word test passes.
3. GUARD — `test/text.test.js`, `it('Given an empty string, When reversed, Then the result is an empty string')`: `sut('')` equals `''`. Passes at step 2 because `''.split('')` is `[]`, and `[].reverse().join('')` is `''`. Not a RED.
4. RED — `test/text.test.js`, `it('Given a character outside the Basic Multilingual Plane, When reversed, Then the surrogate pair stays whole')`: `sut('a😀b')` must equal `'b😀a'`.
   - Expected failure: the step-2 code splits the emoji into two surrogate code units. Actual value is `'b\ude00\ud83da'`, so `assert.equal` fails with a diff that shows the broken pair.
5. GREEN — `src/text.js`: change the body to `[...text].reverse().join('')`. Astral test and word test pass. Empty test still passes.
6. REFACTOR — none. The function is one expression with no names, branches or duplication to clean. Confirm by reading `src/text.js` that `shout` is unchanged.

### Gate

```bash
npm test
```

Expected: all tests pass, 4 tests reported (1 `shout`, 3 `reverse`), exit code 0.

### Commit

```
feat(text): add reverse
```
