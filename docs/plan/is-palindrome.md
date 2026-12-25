# Plan — is-palindrome

> Source: design doc `docs/design/is-palindrome.md` · Rulings none

## Part 1 — isPalindrome export

### Context

- Goal: add `isPalindrome(text)` as a new named export of `src/text.js`. It returns `true` when `text` equals its own reverse, using the `reverse` already defined in the same module. Design: docs/design/is-palindrome.md (read-only). Design decisions are final:
  - D1: the body is `text === reverse(text)`. Do not write an index loop. Do not split the text a second time.
  - D2: `''` returns `true`. Add no branch for it.
  - D3: the unit is the code point, inherited from `reverse`. Do not add grapheme segmentation or NFC normalisation.
  - D4: no `typeof` guard and no `String()` coercion. Non-string input fails inside `reverse` with its own `TypeError`, or returns `false` for arrays.
- Requirements this part delivers (from the design, numbered as there):
  1. `isPalindrome` is a named export of `src/text.js`, written `export const isPalindrome = (text) => ...`.
  2. `isPalindrome('level')` is `true`.
  3. `isPalindrome('toy')` is `false`.
  4. `isPalindrome('')` is `true`.
  5. `isPalindrome` calls the `reverse` of the same module. It does not re-implement reversal.
  6. No case or punctuation normalisation: `isPalindrome('Level')` is `false`.
  7. No new dependency. The other exports and package.json stay unchanged.
- Public or internal: **PUBLIC**. `isPalindrome` is a named export of `src/text.js`, the module's public surface, and requirement 1 requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. src/ holds only `src/text.js`. There is no index.js.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - package.json: no change (requirement 7).
  - README.md (read-only, plain text): not edited. The design puts README edits out of scope.
  - BACKLOG.md (read-only, plain text): not edited. Ticking T-004 is not part of this change.
  - .claude/workflow.md (read-only, plain text): not edited. Out of scope per design.
- Current `src/text.js` (edited by this part). It has exactly four lines, all expression-bodied named arrow exports:
  ```
  export const shout = (text) => `${text.toUpperCase()}!`;
  export const reverse = (text) => [...text].reverse().join('');
  export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
  export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
  ```
  Leave the four lines byte-identical. Append `isPalindrome` as a fifth line, after `capitalize`. Its body must reference the `reverse` binding of this module, not a copy.
- Current `test/text.test.js` (edited by this part). Line 3 is `import { capitalize, countWords, reverse, shout } from '../src/text.js';`. It has `describe('shout')` (1 test), `describe('reverse')` (3 tests), `describe('countWords')` (4 tests) and `describe('capitalize')` (5 tests). The baseline `npm test` reports 13 tests, 13 passing.
- Test style: `import assert from 'node:assert/strict';`. `it` titles are `'Given …, When …, Then …'`. Bodies use `// Arrange`, `// Act`, `// Assert` comments, `const sut = <fn>;`, and `assert.equal(result, <expected>);`.
- Edit plan for `test/text.test.js`:
  - Change line 3 to `import { capitalize, countWords, isPalindrome, reverse, shout } from '../src/text.js';`.
  - Append one `describe('isPalindrome', ...)` block at the end of the file, after the `capitalize` block. It holds five `it` blocks, added in the TDD order below.
- Pinned inputs and expected outputs (Node v22.22.3, from the design matrix):
  - `'level'` → `true`
  - `'toy'` → `false`
  - `''` → `true`
  - `'Level'` → `false`
  - `'a😀a'` → `true` (an astral character stays whole, so the reversed text is equal)
- Not tested (design "Out of scope"): grapheme-aware cases such as `'ae\u0301a'`, punctuation and space removal, non-string input. Do not add tests for them. The design documents the limit; it does not enshrine it.
- Files touched: `src/text.js` and `test/text.test.js`. Nothing else. Do not touch package.json, README.md, BACKLOG.md or any file under docs/.
- Gate runs from the repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Provenance: no backlog ids (`T-004`), design ids (`D1`–`D4`, `R1`–`R7`) or phase names in `src/text.js` or `test/text.test.js`. Test titles describe behaviour only.

### TDD steps

Order matters: each RED runs against the code as it stands at that step, earlier GREENs included.

1. RED — `test/text.test.js`: change the import on line 3 to include `isPalindrome`. Append `describe('isPalindrome')` with one `it('Given a palindrome word, When checked, Then the result is true')`: `sut('level')` must equal `true`.
   - Expected failure: `isPalindrome` does not exist in `src/text.js` yet. Node fails the whole file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'isPalindrome'`. None of the 13 existing tests run.
2. GREEN (minimal) — `src/text.js`: append the fifth line `export const isPalindrome = (text) => text === reverse(text);`. The `'level'` test passes.
3. GUARD — `test/text.test.js`: add four `it` blocks in the same `describe('isPalindrome')`, each with the same AAA shape. All four pass against the step-2 code, so none is RED:
   - `it('Given a word that is not a palindrome, When checked, Then the result is false')`: `sut('toy')` equals `false`. Passes because `'toy' === 'yot'` is `false`.
   - `it('Given an empty string, When checked, Then the result is true')`: `sut('')` equals `true`. Passes because `'' === reverse('')`, that is `'' === ''`.
   - `it('Given a word with a capital letter, When checked, Then the result is false')`: `sut('Level')` equals `false`. Passes because the reverse is `'leveL'`, and the comparison is exact.
   - `it('Given a palindrome with a character outside the Basic Multilingual Plane, When checked, Then the result is true')`: `sut('a😀a')` equals `true`. Passes because `reverse` splits by code point and keeps the surrogate pair whole. This test becomes RED only if `reverse` is changed to split by code unit, which is a regression guard, not a current RED.
4. REFACTOR — none. The function is one expression with no names, branches or duplication. Confirm by reading `src/text.js` that the `shout`, `reverse`, `countWords` and `capitalize` lines are byte-identical to the Context block.

### Gate

```bash
npm test
```

Expected: all tests pass. 18 tests reported (1 `shout`, 3 `reverse`, 4 `countWords`, 5 `capitalize`, 5 `isPalindrome`), 0 failing, exit code 0.

### Commit

```
feat(text): add isPalindrome
```
