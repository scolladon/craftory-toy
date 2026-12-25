# Plan — truncate-text

> Source: design doc `docs/design/truncate-text.md` · Rulings none

## Part 1 — truncate export

### Context

- Goal: add `truncate(text, max)` as a new named export of `src/text.js`. It keeps the first `max` characters of `text`, where a character is a code point. A text with `max` or fewer characters is returned as is. Design: docs/design/truncate-text.md (read-only). Design decisions are final:
  - D1: the unit is the code point, as in `reverse`. Do not use `text.slice(0, max)` as the final form. Do not add grapheme segmentation (`Intl.Segmenter`).
  - D2: one expression, `[...text].slice(0, max).join('')`. Do not add an explicit length branch or a named helper.
  - D3: no guard for `max`. Do not add a `typeof`, `Number.isInteger` or `Math.max` check. Out-of-contract `max` follows `slice` and is not tested.
- Requirements this part delivers (numbered as in the design):
  1. `truncate` is a named export of `src/text.js`, written `export const truncate = (text, max) => ...`.
  2. `truncate('a toy text', 5)` is `'a toy'`.
  3. `truncate('toy', 5)` is `'toy'`.
  4. Length counts code points. `truncate('a😀', 2)` is `'a😀'`.
  5. A surrogate pair is never split. `truncate('a😀b', 2)` is `'a😀'`.
  6. No ellipsis, no suffix, no new dependency. The other exports and `package.json` stay unchanged.
- Public or internal: **PUBLIC**. `truncate` is a named export of `src/text.js`, the module's public surface, and requirement 1 requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. `src/` holds only `src/text.js`. There is no index file.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - `package.json`: no change (requirement 6).
  - README and BACKLOG: grep finds no export list in README that names the other `text.js` exports. Do not edit README or BACKLOG in this part. Ticking T-005 is not a design requirement.
- Current `src/text.js` (edited by this part). It has exactly five lines, all expression-bodied named arrow exports:
  ```
  export const shout = (text) => `${text.toUpperCase()}!`;
  export const reverse = (text) => [...text].reverse().join('');
  export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
  export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
  export const isPalindrome = (text) => text === reverse(text);
  ```
  Leave the five lines byte-identical. Append `truncate` as a sixth line, after `isPalindrome`.
- Current `test/text.test.js` (edited by this part). Line 3 is `import { capitalize, countWords, isPalindrome, reverse, shout } from '../src/text.js';`. It has `describe('shout')` (1 test), `describe('reverse')` (3 tests), `describe('countWords')` (4 tests), `describe('capitalize')` (5 tests) and `describe('isPalindrome')` (5 tests). The baseline `npm test` reports 18 tests, 18 passing.
- Test style: `import assert from 'node:assert/strict';`. `it` titles are `'Given …, When …, Then …'`. Bodies use `// Arrange`, `// Act`, `// Assert` comments, `const sut = <fn>;`, and `assert.equal(result, <expected>);`.
- Edit plan for `test/text.test.js`:
  - Change line 3 to `import { capitalize, countWords, isPalindrome, reverse, shout, truncate } from '../src/text.js';`.
  - Append one `describe('truncate', ...)` block at the end of the file, after the `isPalindrome` block. It holds five `it` blocks, added in the TDD order below.
- Pinned inputs and expected outputs (Node v22.22.3, from the design matrix):
  - `'a toy text'`, `5` → `'a toy'`
  - `'toy'`, `5` → `'toy'`
  - `''`, `3` → `''`
  - `'a😀'`, `2` → `'a😀'`
  - `'a😀b'`, `2` → `'a😀'`
  - Code-unit slicing gives `'a\ud83d'` for the two astral rows. That is why the astral rows are RED against the intermediate GREEN-1 below.
- Not tested (design "Out of scope"): grapheme cases such as `'ae\u0301a'` and `'🇫🇷'`, out-of-contract `max` values, non-string `text`. Do not add tests for them.
- Files touched: `src/text.js` and `test/text.test.js`. Nothing else. Do not touch `package.json`, README.md, BACKLOG.md or any file under `docs/`.
- Gate runs from the repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Provenance: no backlog ids (`T-005`), design ids (`D1`–`D3`, `R1`–`R6`) or phase names in `src/text.js` or `test/text.test.js`. Test titles describe behaviour only.

### TDD steps

Order matters: each RED runs against the code as it stands at that step, earlier GREENs included. GREEN-1 is an intermediate, deliberately code-unit based. RED-2 forces the code-point form of D1.

1. RED — `test/text.test.js`: change the import on line 3 to include `truncate`. Append `describe('truncate')` with one `it('Given a text longer than max, When truncated, Then only the first max characters are kept')`: `sut('a toy text', 5)` must equal `'a toy'`.
   - Expected failure: `truncate` does not exist in `src/text.js` yet. Node fails the whole file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'truncate'`. None of the 18 existing tests run.
2. GREEN (minimal) — `src/text.js`: append the sixth line `export const truncate = (text, max) => text.slice(0, max);`. The test passes.
3. GUARD — `test/text.test.js`: add two `it` blocks in the same `describe('truncate')`, each with the same AAA shape. Both pass against the step-2 code, so neither is RED:
   - `it('Given a text shorter than max, When truncated, Then the text is returned as is')`: `sut('toy', 5)` equals `'toy'`. Passes because `'toy'.slice(0, 5)` is `'toy'`.
   - `it('Given an empty string, When truncated, Then the result is an empty string')`: `sut('', 3)` equals `''`. Passes because `''.slice(0, 3)` is `''`.
4. RED — `test/text.test.js`: add two `it` blocks in the same `describe('truncate')`, with the same AAA shape:
   - `it('Given a character outside the Basic Multilingual Plane at the cut, When truncated, Then the surrogate pair stays whole')`: `sut('a😀', 2)` must equal `'a😀'`.
     - Expected failure: `AssertionError` with actual `'a\ud83d'` and expected `'a😀'`. The step-2 code slices by code unit, so the pair is cut after its high surrogate.
   - `it('Given a character outside the Basic Multilingual Plane inside a longer text, When truncated, Then the surrogate pair is kept whole')`: `sut('a😀b', 2)` must equal `'a😀'`.
     - Expected failure: `AssertionError` with actual `'a\ud83d'` and expected `'a😀'`, for the same reason.
5. GREEN — `src/text.js`: replace the sixth line with `export const truncate = (text, max) => [...text].slice(0, max).join('');`. This is the D1 and D2 form. All five `truncate` tests pass, and the 18 existing tests still pass.
6. REFACTOR — none. The function is one expression with no names, branches or duplication. Confirm by reading `src/text.js` that the first five lines are byte-identical to the Context block.

### Gate

```bash
npm test
```

Expected: all tests pass. 23 tests reported (1 `shout`, 3 `reverse`, 4 `countWords`, 5 `capitalize`, 5 `isPalindrome`, 5 `truncate`), 0 failing, exit code 0.

### Commit

```
feat(text): add truncate
```
