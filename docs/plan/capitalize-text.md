# Plan — capitalize-text

> Source: design doc `docs/design/capitalize-text.md` · Rulings none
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

## Part 1 — capitalize export with first-letter upper casing

### Context

- Goal: add `capitalize(text)` as a new named export of `src/text.js`. It returns `text` with its first Unicode letter upper-cased and every other character unchanged. Design: docs/design/capitalize-text.md (read-only). Design decisions are final: D1 `/\p{L}/u` as the definition of "first letter" (replace with no `g` flag), D2 no non-string guard, D3 `toUpperCase()` with no locale argument.
- Public or internal: **PUBLIC**. `capitalize` is a named export of `src/text.js`, the module's public surface, and the design requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. `src/` holds only `src/text.js`; there is no `index.js`.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - `package.json`: no change. Design requirement 7 forbids it.
  - `README.md` (read-only, plain text) is not edited. The design rules out README edits (out of scope). Do not edit it.
  - `.claude/workflow.md` (read-only, plain text): not edited. Out of scope per design.
- Current `src/text.js` (edited by this part). It has exactly three lines, all expression-bodied named arrow exports:
  ```
  export const shout = (text) => `${text.toUpperCase()}!`;
  export const reverse = (text) => [...text].reverse().join('');
  export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
  ```
  Leave the three lines byte-identical. Append `capitalize` as a fourth line, after `countWords`.
- Current `test/text.test.js` (edited by this part). Line 3 is `import { countWords, reverse, shout } from '../src/text.js';`. It has `describe('shout')` (1 test), `describe('reverse')` (3 tests) and `describe('countWords')` (4 tests). Test style: `import assert from 'node:assert/strict';`, `it` titles of the form `'Given …, When …, Then …'`, body with `// Arrange`, `// Act`, `// Assert` comments and `const sut = <fn>;`, assertion `assert.equal(result, <expected>);`.
- Edit plan for `test/text.test.js`:
  - Change line 3 to `import { capitalize, countWords, reverse, shout } from '../src/text.js';`.
  - Append one `describe('capitalize', ...)` block at the end of the file, after the `countWords` block. Five `it` blocks, added in the TDD order below.
- Pinned test inputs and expected outputs (Node 22, from the design matrix). Use these exact code points:
  - `'toy'` → `'Toy'`.
  - `''` → `''`.
  - `' toy'` (one leading ASCII space) → `' Toy'`.
  - `'\u{10428}ther'` (DESERET SMALL LETTER LONG I, astral, followed by `ther`) → `'\u{10400}ther'` (DESERET CAPITAL LETTER LONG I). In the test file, write the literal characters `'𐐨ther'` and `'𐐀ther'`, or the escapes; both give the same code points.
  - `'toy text'` → `'Toy text'`.
- Not tested in this part (design "Out of scope" and D2/D3): non-string input, locale-specific casing, idempotence. Do not add tests for them.
- Gate runs from repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Files touched: `src/text.js`, `test/text.test.js`. Nothing else. Do not touch `package.json`, `README.md`, `BACKLOG.md` or any file under `docs/`.
- Provenance: no backlog ids, phase names or design ids in `src/text.js` or `test/text.test.js`. Test titles describe behaviour only.

### TDD steps

Order matters: each RED runs against the code as it stands at that step, earlier GREENs included.

1. RED — `test/text.test.js`: change the import on line 3 to include `capitalize`. Append `describe('capitalize')` with one `it('Given a word, When capitalized, Then its first letter is upper case')`: `sut('toy')` must equal `'Toy'`.
   - Expected failure: `capitalize` does not exist in `src/text.js` yet. Node fails the whole file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'capitalize'`. The 8 existing tests do not run.
2. GREEN (minimal) — `src/text.js`: append the fourth line `export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);`. The `'toy'` test passes.
3. GUARD — `test/text.test.js`, add two `it` blocks in the same `describe('capitalize')`, same AAA shape:
   - `it('Given an empty string, When capitalized, Then the result is an empty string')`: `sut('')` equals `''`. Passes because `''.charAt(0)` is `''` and `''.slice(1)` is `''`.
   - `it('Given a multi-word text, When capitalized, Then only the first letter changes')`: `sut('toy text')` equals `'Toy text'`. Passes because the first UTF-16 unit is `t` and the rest is sliced through unchanged.
4. RED — `test/text.test.js`, add two `it` blocks:
   - `it('Given a leading space before a word, When capitalized, Then the first letter after the space is upper case')`: `sut(' toy')` must equal `' Toy'`. Expected failure: the step-2 code reads index 0 only. It returns `' toy'`, so `assert.equal` reports `actual ' toy', expected ' Toy'`.
   - `it('Given a letter outside the Basic Multilingual Plane first, When capitalized, Then the whole letter is upper cased')`: `sut('𐐨ther')` must equal `'𐐀ther'`. Expected failure: index 0 is a lone high surrogate. `toUpperCase` leaves it unchanged, so the result is `'𐐨ther'`, and `assert.equal` reports `actual '𐐨ther', expected '𐐀ther'`.
   - Both REDs fail for the same reason: the step-2 code cannot see a letter that is not at index 0 or is a surrogate pair.
5. GREEN (minimal) — `src/text.js`: replace the body of the fourth line with `export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());`. The `/u` flag keeps a surrogate pair whole, and the callback upper-cases that one letter. Both step-4 REDs pass. The GUARDs and the step-1 test still pass.
6. REFACTOR — none. The function is one expression with no names, branches or duplication. Confirm by reading `src/text.js` that the `shout`, `reverse` and `countWords` lines are byte-identical to the Context block.

### Gate

```bash
npm test
```

Expected: all tests pass. 13 tests reported (1 `shout`, 3 `reverse`, 4 `countWords`, 5 `capitalize`), 0 failing, exit code 0.

### Commit

```
feat(text): add capitalize
```
