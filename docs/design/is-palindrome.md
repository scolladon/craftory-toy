# Design — is-palindrome

> Brief: `isPalindrome(text)` exported from `src/text.js` returns whether a text reads the same in both directions. It uses the existing `reverse` (T-004).
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds `shout`, `reverse`, `countWords`, `capitalize`. All are named arrow exports with an expression body and no guards.
- `reverse` is `(text) => [...text].reverse().join('')`. It splits by code point (`docs/design/reverse-text.md`, D1).
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies.
- `BACKLOG.md` T-004 evidence: `isPalindrome('level')` is `true`; `isPalindrome('toy')` is `false`. T-004 depends on T-001, which is done.
- No `DOCTRINE.md` and no rulings file exist in this repo.

## Requirements

1. `isPalindrome` is a named export of `src/text.js`, declared as `export const isPalindrome = (text) => ...`.
2. `isPalindrome('level')` returns `true`.
3. `isPalindrome('toy')` returns `false`.
4. `isPalindrome('')` returns `true`.
5. `isPalindrome` calls the `reverse` defined in the same module. It does not re-implement reversal.
6. No case or punctuation normalisation. `isPalindrome('Level')` returns `false`.
7. No new dependency. No change to the other exports or to `package.json`.

## Design

Signature and shape:

```js
export const isPalindrome = (text) => text === reverse(text);
```

A text reads the same in both directions when it equals its reverse. `reverse` is pure, so the function is pure. It has no branch and no early return.

Pinned behaviour (Node v22.22.3, probe run in a `mktemp` directory outside the repo, importing the current `src/text.js`):

| Input | `isPalindrome` | Note |
|---|---|---|
| `'level'` | `true` | brief evidence |
| `'toy'` | `false` | brief evidence |
| `''` | `true` | `reverse('')` is `''` |
| `'a'` | `true` | one character |
| `'abba'` | `true` | even length |
| `'Level'` | `false` | case is not normalised (brief) |
| `'a b'` | `false` | space counts as a character |
| `'A man, a plan'` | `false` | punctuation and spaces are not removed (brief) |
| `'a😀a'` | `true` | astral character stays whole |
| `'a😀b'` | `false` | |
| `'🇫🇷🇷🇫'` | `true` | regional indicators reversed per code point |
| `'ae\u0301a'` (`aéa`, decomposed) | `false` | combining mark moves onto `e` on reverse |
| `'e\u0301e'` (`ée`, decomposed) | `true` | |

Reading: the comparison inherits the code-point unit of `reverse`. Every astral case is handled. A decomposed accent is treated as a separate code point, so `ae\u0301a` is `false` even though it looks like a palindrome. Fixing that needs grapheme splitting, which the brief does not ask for (see Out of scope).

Non-string input (same script):

| Input | Result |
|---|---|
| `undefined`, `null`, `123` | `TypeError: text is not iterable` (thrown by `reverse`) |
| `['a', 'a']` | `false` (no error; `reverse` joins the array, and an array is never `===` a string) |

Error semantics: no guard and no catch. Non-string input fails in `reverse` with the same `TypeError` that `reverse` already gives. The array case returns `false` silently. That matches `reverse`, which also accepts arrays (`docs/design/reverse-text.md`, D2).

Edge behaviour: an empty string and a one-character string are palindromes.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | How to compare with the reverse | (a) `text === reverse(text)`. (b) two-index loop from both ends. (c) compare `[...text]` with its reverse array | **(a) `text === reverse(text)`** | The brief requires reuse of `reverse`. (b) re-implements reversal. (c) duplicates the split that `reverse` already does. Trade-off: reuse and KISS -> (a). Basis: brief ("uses `reverse`") and owner principles YAGNI/KISS. |
| D2 | Empty string result | (a) `true`: `'' === ''`. (b) `false`: an empty text is not a palindrome. (c) throw | **(a) `true`** | The definition "equals its reverse" gives `true` with no extra code. (b) and (c) need a branch with no caller. Trade-off: definition purity -> (a). Basis: the brief's definition and `reverse('')` returning `''` (`reverse-text.md`, edge rule). |
| D3 | Unit for combining marks | (a) inherit `reverse`'s code-point unit. (b) grapheme units via `Intl.Segmenter`. (c) NFC-normalise both sides, then compare | **(a) inherit code point** | (b) and (c) add a second definition of "character" inside one function. The brief fixes the reuse of `reverse`. Trade-off: scope and single definition of a character -> (a). Basis: brief ("uses `reverse`") and owner principle "no scope beyond the brief". `reverse-text.md` D1 already rejected grapheme units for the same reason. |
| D4 | Non-string input | (a) no guard. (b) `typeof text !== 'string'` check that throws. (c) coerce with `String(text)` | **(a) no guard** | Matches `shout`, `reverse`, `countWords`, `capitalize`, which have no guards. Coercion would turn `undefined` into `'undefined'` and return `false` silently. A guard has no caller that passes non-strings. Trade-off: types over runtime checks -> (a). Basis: house rule (`reverse-text.md`, D2) and "types over runtime checks". |

## Test strategy

Unit tests in `test/text.test.js`, one `describe('isPalindrome')` block placed after the `capitalize` block. Each case is a Given/When/Then `it` with AAA comments and `const sut = isPalindrome`.

| Case | Input | Expected | Role |
|---|---|---|---|
| Palindrome word | `'level'` | `true` | brief evidence; red driver |
| Non-palindrome word | `'toy'` | `false` | brief evidence |
| Empty string | `''` | `true` | D2 |
| Case is not normalised | `'Level'` | `false` | pins the brief's exclusion |
| Astral character | `'a😀a'` | `true` | fails if the comparison used `split('')` (code units), so it guards D1 and the reuse of `reverse` |

No property test: the function has no parser or round-trip pair. Coverage: the single expression is covered by the `level` and `toy` cases; the astral case covers the reason the code-point unit matters.

Gate: `npm test` must pass before the commit.

## Out of scope

- Grapheme-aware palindromes (`ae\u0301a` reads as `aéa`, `false` today). Needs `Intl.Segmenter` and a second definition of "character". Not in the brief; same reason as `reverse-text.md` D1. Not tested, so the limit is documented, not enshrined.
- Case folding and punctuation or space removal (`'A man, a plan, a canal: Panama'`). The brief excludes them.
- Runtime type guard for non-string input (D4).
- Other `BACKLOG.md` items (T-005, T-006). Separate runs.
- README and `.claude/workflow.md` edits: not needed for this function.
