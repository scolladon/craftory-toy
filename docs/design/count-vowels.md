# Design — count-vowels

> Brief: `countVowels(text)` exported from `src/text.js` returns the number of vowels in a text. A vowel is one of `a`, `e`, `i`, `o`, `u`, in lower or upper case. Evidence: `countVowels('a toy text')` is `3`, `countVowels('')` is `0`, `countVowels('AEIOU')` is `5`.
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds `shout`, `reverse`, `countWords`, `capitalize`, `isPalindrome`, `truncate`. All are named arrow exports with an expression body and no guards.
- `countWords` (`src/text.js` line 3) is the closest shape: `text.match(/\S+/g)?.length ?? 0`. A regex match, a `?.length`, and a `?? 0` for no match.
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies. Baseline before this change: 23 tests, 23 pass.
- No `DOCTRINE.md` and no rulings file exist in this repo. The house decisions come from the `docs/design/*.md` files.

## Requirements

1. `countVowels` is a named export of `src/text.js`, declared as `export const countVowels = (text) => ...`.
2. `countVowels('a toy text')` returns `3`.
3. `countVowels('')` returns `0`.
4. `countVowels('AEIOU')` returns `5`. Upper case vowels count.
5. `y` is not a vowel. Accented letters are not vowels (brief definition). Only the precomposed form is pinned; see Out of scope.
6. No guard for non-string input. No new dependency. No change to the other exports or to `package.json`.

## Design

Signature and shape:

```js
export const countVowels = (text) => text.match(/[aeiou]/gi)?.length ?? 0;
```

`match` with the global and case-insensitive flags returns every vowel, or `null` when there is none. `?.length` gives the count. `?? 0` turns `null` into `0`. This is the same shape as `countWords`. The function is pure.

Pinned behaviour (Node v22.22.3, probe run in a `mktemp` directory outside the repo). Three candidate forms were compared:

- (a) `text.match(/[aeiou]/gi)?.length ?? 0` (chosen)
- (b) `[...text].filter((c) => 'aeiouAEIOU'.includes(c)).length`
- (c) `text.replace(/[^aeiou]/gi, '').length`

| Input | (a) regex | (b) spread + filter | (c) replace | Note |
|---|---|---|---|---|
| `'a toy text'` | 3 | 3 | 3 | brief evidence |
| `''` | 0 | 0 | 0 | brief evidence |
| `'AEIOU'` | 5 | 5 | 5 | brief evidence |
| `'YyY'` | 0 | 0 | 0 | `y` is not a vowel |
| `'é'` (U+00E9) | 0 | 0 | 0 | precomposed accent is not a vowel |
| `'e\u0301'` | 1 | 1 | 1 | decomposed: the base `e` counts, the combining mark does not |
| `'ı'`, `'ſ'`, `'İ'` | 0 | 0 | 0 | `/i` does not fold non-ASCII letters onto `a e i o u` |
| `'a😀e'` | 2 | 2 | 2 | astral character is not a vowel; no split |
| `'\ud83dA'` | 1 | 1 | 1 | lone surrogate is kept, `A` counts |
| `'ＡＢ'` (fullwidth) | 0 | 0 | 0 | not ASCII |
| `'a\tb\nc'` | 1 | 1 | 1 | whitespace is ignored |

All three forms agree on every row. The unit question ("code point or code unit") does not change the count, because no astral character and no surrogate half matches a vowel. So the regex runs on code units without the `u` flag.

Error semantics for non-string input (same probe):

| Input | Result |
|---|---|
| `null` | `TypeError: Cannot read properties of null (reading 'match')` |
| `undefined` | `TypeError: Cannot read properties of undefined (reading 'match')` |
| `42` | `TypeError: text.match is not a function` |
| `['a', 'e']` | `TypeError: text.match is not a function` |

Nothing is caught. The `TypeError` from the runtime is the error.

Edge behaviour: an empty text returns `0`. A text with no vowels returns `0`. Each vowel occurrence counts once.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | Counting form | (a) `text.match(/[aeiou]/gi)?.length ?? 0`. (b) `[...text].filter((c) => 'aeiouAEIOU'.includes(c)).length`. (c) `text.replace(/[^aeiou]/gi, '').length` | **(a) regex match** | All three agree on all 11 pinned rows, so the choice is about shape. (a) is one expression and mirrors `countWords`. (b) needs a vowel list. (c) builds a new string just to measure it. Trade-off: KISS and the house shape -> (a). Basis: `countWords` in `src/text.js` line 3, and the pinned matrix above. |
| D2 | Unit of "character" for the match | (a) code units, no `u` flag. (b) code points, `u` flag. (c) grapheme clusters, `Intl.Segmenter` | **(a) code units, no `u` flag** | The count does not change between the three. Astral characters and lone surrogates never match a vowel (pinned rows `'a😀e'` and `'\ud83dA'`). (b) adds a flag with no effect on the result. (c) adds ICU and a second definition of "character" for no gain. Trade-off: KISS, no flag without a reason -> (a). Basis: pinned matrix; `truncate-text.md` D1 and `reverse-text.md` D1 pick code points only where the unit changes the output. |
| D3 | Guard for non-string input | (a) no guard; the runtime throws `TypeError`. (b) `typeof text !== 'string'` check that throws. (c) coerce with `String(text)` | **(a) no guard** | No caller passes a non-string. The house has no guards (`shout`, `reverse`, `countWords`, `capitalize`, `isPalindrome`, `truncate`). (b) adds a runtime check with no caller. (c) turns `null` into `'null'` and returns `0`, which hides the bad input. Trade-off: types over runtime checks, no speculative behaviour -> (a). Basis: owner principles "types over runtime checks" and YAGNI, plus `reverse-text.md` D2 and `truncate-text.md` D3. |

## Test strategy

Unit tests in `test/text.test.js`. Add `countVowels` to the import on line 3. Add one `describe('countVowels')` block after the `truncate` block. Each case is a Given/When/Then `it` with AAA comments and `const sut = countVowels`.

| Case | Input | Expected | Role |
|---|---|---|---|
| Text with vowels and consonants | `'a toy text'` | `3` | brief evidence; red driver |
| Empty string | `''` | `0` | brief evidence |
| Upper case vowels | `'AEIOU'` | `5` | brief evidence; covers the `i` flag |

The red step is the missing export: `import { countVowels }` fails with a SyntaxError, so the whole file fails until `countVowels` is exported. The green step is the one expression above.

No property test: the function has no parser or round-trip pair. The pinned matrix covers the accent, `y`, and astral rows. Those rows are pinned in this doc, not tested, because the brief does not define them.

Gate: `npm test` must pass before the commit.

## Out of scope

- Counting `y` as a vowel. The brief defines the vowels as `a`, `e`, `i`, `o`, `u`.
- Accented vowels (`é`, `à`, and so on). The brief says they are outside the definition. The pinned `'é'` row shows the current behaviour, not a promise.
- Grapheme-aware counting (`'e\u0301'` counts once because the base letter is `e`). Needs `Intl.Segmenter`. Not in the brief.
- Runtime guard for non-string input (D3). Pinned above, not tested.
- Other `BACKLOG.md` items. Separate runs.
- `.claude/workflow.md` edits: not needed for this function. README changes only its function count.
