# Plan — count-vowels

> Source: design doc `docs/design/count-vowels.md` · Rulings none

## Part 1 — countVowels export

### Context

- Goal: add `countVowels(text)` as a new named export of `src/text.js`. It returns the number of vowels in `text`. A vowel is one of `a`, `e`, `i`, `o`, `u`, in lower or upper case. `y`, accented letters and non-ASCII look-alikes are not vowels. Design: docs/design/count-vowels.md (read-only). Design decisions are final:
  - D1: the counting form is `text.match(/[aeiou]/gi)?.length ?? 0`. Do not use the spread-and-filter form or the replace form.
  - D2: code units, no `u` flag. Do not add `u`, `Intl.Segmenter` or any grapheme logic.
  - D3: no guard for non-string input. Do not add a `typeof` check, a `String(text)` coercion or a try/catch. A non-string `text` throws the runtime `TypeError` and is not tested.
- Requirements this part delivers (numbered as in the design):
  1. `countVowels` is a named export of `src/text.js`, written `export const countVowels = (text) => ...`.
  2. `countVowels('a toy text')` returns `3`.
  3. `countVowels('')` returns `0`.
  4. `countVowels('AEIOU')` returns `5`. Upper case vowels count.
  5. `y` is not a vowel. Accented letters are not vowels. Pinned in the design, not tested.
  6. No guard for non-string input. No new dependency. The other exports and `package.json` stay unchanged.
- Public or internal: **PUBLIC**. `countVowels` is a named export of `src/text.js`, the module's public surface, and requirement 1 requires it.
- Downstream surface gates for this repo, checked and found empty:
  - Barrel or index re-export: none. `src/` holds only `src/text.js`. There is no index file.
  - Generated API report, exhaustiveness switch, registry: none in this repo.
  - `package.json`: no change (requirement 6).
  - README: no export list. It names no `text.js` export. Do not edit README.
  - BACKLOG: the `T-006` line already describes `countVowels`. Ticking it is not a design requirement. Do not edit `BACKLOG.md` in this part.
- Current `src/text.js` (edited by this part). It has exactly six lines, all expression-bodied named arrow exports:
  ```
  export const shout = (text) => `${text.toUpperCase()}!`;
  export const reverse = (text) => [...text].reverse().join('');
  export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
  export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
  export const isPalindrome = (text) => text === reverse(text);
  export const truncate = (text, max) => [...text].slice(0, max).join('');
  ```
  Leave the six lines byte-identical. Append `countVowels` as a seventh line, after `truncate`.
- Current `test/text.test.js` (edited by this part). Line 3 is `import { capitalize, countWords, isPalindrome, reverse, shout, truncate } from '../src/text.js';`. It has `describe('shout')` (1 test), `describe('reverse')` (3 tests), `describe('countWords')` (4 tests), `describe('capitalize')` (5 tests), `describe('isPalindrome')` (5 tests) and `describe('truncate')` (5 tests). The baseline `npm test` reports 23 tests, 23 passing.
- Test style: `import assert from 'node:assert/strict';`. `it` titles are `'Given …, When …, Then …'`. Bodies use `// Arrange`, `// Act`, `// Assert` comments, `const sut = <fn>;`, and `assert.equal(result, <expected>);`.
- Edit plan for `test/text.test.js`:
  - Change line 3 to `import { capitalize, countVowels, countWords, isPalindrome, reverse, shout, truncate } from '../src/text.js';`.
  - Append one `describe('countVowels', ...)` block at the end of the file, after the `truncate` block. It holds three `it` blocks, added in the TDD order below.
- Pinned inputs and expected outputs (Node v22.22.3, from the design matrix):
  - `'a toy text'` → `3`
  - `''` → `0`
  - `'AEIOU'` → `5`
- Not tested (design "Out of scope"): `'YyY'`, `'é'`, `'e\u0301'`, `'a😀e'`, `'\ud83dA'`, fullwidth letters, `null`, `undefined`, `42`, arrays. Do not add tests for them.
- Files touched: `src/text.js` and `test/text.test.js`. Nothing else. Do not touch `package.json`, README.md, BACKLOG.md or any file under `docs/`.
- Gate runs from the repo root: `npm test` (`node --test`). Node `>=22`, no dependencies.
- Provenance: no backlog ids (`T-006`), design ids (`D1`–`D3`, `R1`–`R6`) or phase names in `src/text.js` or `test/text.test.js`. Test titles describe behaviour only.

### TDD steps

Order matters: each RED runs against the code as it stands at that step, earlier GREENs included.

1. RED — `test/text.test.js`: change the import on line 3 to include `countVowels`. Append `describe('countVowels')` with one `it('Given a text with vowels and consonants, When counted, Then each vowel is counted')`: `sut('a toy text')` must equal `3`.
   - Expected failure: `countVowels` does not exist in `src/text.js` yet. Node fails the whole file at import with `SyntaxError: The requested module '../src/text.js' does not provide an export named 'countVowels'`. None of the 23 existing tests run.
2. GREEN (minimal) — `src/text.js`: append the seventh line `export const countVowels = (text) => text.match(/[aeiou]/gi)?.length ?? 0;`. The test passes, and the 23 existing tests still pass.
3. GUARD — `test/text.test.js`: add two `it` blocks in the same `describe('countVowels')`, each with the same AAA shape. Both pass against the step-2 code, so neither is RED:
   - `it('Given an empty string, When counted, Then the result is zero')`: `sut('')` equals `0`. Passes because `''.match(/[aeiou]/gi)` is `null`, and `null?.length ?? 0` is `0`.
   - `it('Given upper case vowels, When counted, Then each one is counted')`: `sut('AEIOU')` equals `5`. Passes because the `i` flag matches each upper case vowel.
4. REFACTOR — none. The function is one expression with no names, branches or duplication. Confirm by reading `src/text.js` that the first six lines are byte-identical to the Context block.

### Gate

```bash
npm test
```

Expected: all tests pass. 26 tests reported (1 `shout`, 3 `reverse`, 4 `countWords`, 5 `capitalize`, 5 `isPalindrome`, 5 `truncate`, 3 `countVowels`), 0 failing, exit code 0.

### Commit

```
feat(text): add countVowels
```
