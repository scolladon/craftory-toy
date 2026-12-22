# Plan — count-words

> Source: design doc `docs/design/count-words.md` · Rulings none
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

## Part 1 — countWords export with whitespace-run counting

### Context

- Goal: add `countWords(text)` as a new named export of `src/text.js`. It returns the number of words in `text`. A word is a maximal run of non-whitespace characters. Design: docs/design/count-words.md (read-only). Design decisions are final: D1 `\S+` as the word definition, D2 no non-string guard, D3 `?? 0` for the empty-match case.
- Public or internal: **PUBLIC**. `countWords` is a named export of `src/text.js`, the module's public surface, and the design requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. `src/` holds only `src/text.js`; there is no `index.js`.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - `package.json`: no change. Design requirement 6 forbids it.
  - `README.md` (read-only, plain text) says "five small text functions" with no per-function list. The design rules out a README edit, so this part does not touch it. The count becomes stale after this part lands. Report it, do not edit it.
- Current `src/text.js` (read-only context, edited by this part), exact two lines:
  ```
  export const shout = (text) => `${text.toUpperCase()}!`;
  export const reverse = (text) => [...text].reverse().join('');
  ```
  Leave both lines byte-identical. Append `countWords` below `reverse`.
- Current `test/text.test.js` (edited by this part): line 3 is `import { reverse, shout } from '../src/text.js';`. It has `describe('shout', ...)` and `describe('reverse', ...)` blocks, each `it` titled Given/When/Then, body AAA with `// Arrange`, `// Act`, `// Assert` comments and `const sut = <fn>;`.
- Edit plan for `test/text.test.js`:
  - Change line 3 to `import { countWords, reverse, shout } from '../src/text.js';`.
  - Append one `describe('countWords', ...)` block after the `reverse` block. Four `it` blocks, in the TDD order below.
- Pinned behaviour (Node 22, from the design matrix):
  - `'a toy text'` → `3`.
  - `''` → `0`.
  - `'  a   b '` → `2`.
  - `'a\tb\nc'` → `3`. The tab and newline are whitespace. `split(' ')` sees only the space and returns `1`.
  - Non-string input: no guard, no test. `undefined` and `null` throw `TypeError` from the property access. Design D2 rejects a guard.
- Gate runs from repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Files touched: `src/text.js`, `test/text.test.js`. Nothing else.

### TDD steps

Order matters: each RED runs against the code as it stands at that step.

1. RED — `test/text.test.js`, `describe('countWords')`, `it('Given words separated by single spaces, When counted, Then each word is counted')`: `sut('a toy text')` must equal `3`. Add the `it` for `''` (`0`) and the `it` for `'  a   b '` (`2`) in the same step, with the same AAA shape.
   - Expected failure: `countWords` does not exist yet. Node fails the whole test file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'countWords'`.
   - Titles: `'Given an empty string, When counted, Then the result is zero'` and `'Given extra spaces around and between words, When counted, Then only the words are counted'`.
2. GREEN (minimal) — `src/text.js`: append `export const countWords = (text) => text.split(' ').filter(Boolean).length;`. The three step-1 tests pass. `''` gives `[''].filter(Boolean)`, which is `[]`. `'  a   b '` gives two non-empty tokens.
3. RED — `test/text.test.js`, `it('Given tabs and newlines between words, When counted, Then each run of non-whitespace is one word')`: `sut('a\tb\nc')` must equal `3`.
   - Expected failure: the step-2 code splits on the space character only. `'a\tb\nc'` stays one token, so `assert.equal` reports `actual 1, expected 3`.
4. GREEN (minimal) — `src/text.js`: replace the body of `countWords` with `text.match(/\S+/g)?.length ?? 0`. The whole line reads `export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;`. The tab and newline test passes. The three step-1 tests still pass.
5. REFACTOR — none. The function is one expression with no names, branches or duplication. Confirm by reading `src/text.js` that the `shout` and `reverse` lines are byte-identical to the Context block.

### Gate

```bash
npm test
```

Expected: all tests pass, 8 tests reported (1 `shout`, 3 `reverse`, 4 `countWords`), 0 failing, exit code 0.

### Commit

```
feat(text): add countWords
```
