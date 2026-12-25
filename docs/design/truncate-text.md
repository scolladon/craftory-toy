# Design — truncate-text

> Brief: `truncate(text, max)` exported from `src/text.js` cuts a text longer than `max` characters to `max` characters. A shorter text is returned as is (T-005).
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds `shout`, `reverse`, `countWords`, `capitalize`, `isPalindrome`. All are named arrow exports with an expression body and no guards.
- "Character" means code point across the module. `reverse` splits with `[...text]` (`docs/design/reverse-text.md`, D1). `isPalindrome` inherits that unit (`docs/design/is-palindrome.md`, D3).
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies.
- `BACKLOG.md` T-005 evidence: `truncate('a toy text', 5)` is `'a toy'`; `truncate('toy', 5)` is `'toy'`.
- No `DOCTRINE.md` and no rulings file exist in this repo.

## Requirements

1. `truncate` is a named export of `src/text.js`, declared as `export const truncate = (text, max) => ...`.
2. `truncate('a toy text', 5)` returns `'a toy'`.
3. `truncate('toy', 5)` returns `'toy'`.
4. Length is counted in code points, as in `reverse`. `truncate('a😀', 2)` returns `'a😀'`, because `a😀` is two characters.
5. A surrogate pair is never split. `truncate('a😀b', 2)` returns `'a😀'`.
6. No ellipsis, no suffix, no new dependency. No change to the other exports or to `package.json`.

## Design

Signature and shape:

```js
export const truncate = (text, max) => [...text].slice(0, max).join('');
```

`[...text]` splits by code point. `slice(0, max)` keeps at most `max` of them. `join('')` rebuilds the string. When the text has `max` or fewer code points, `slice` keeps all of them and the result equals the input. So no branch is needed. The function is pure.

Pinned behaviour (Node v22.22.3, probe run in a `mktemp` directory outside the repo, against the expression above and against `text.slice(0, max)` for comparison):

| Input (`text`, `max`) | `[...text].slice(0, max).join('')` | `text.slice(0, max)` (code unit) | Note |
|---|---|---|---|
| `'a toy text'`, `5` | `'a toy'` | `'a toy'` | brief evidence |
| `'toy'`, `5` | `'toy'` | `'toy'` | brief evidence |
| `''`, `3` | `''` | `''` | empty text |
| `'a😀'`, `2` | `'a😀'` | `'a\ud83d'` | **unit matters**: code unit cuts the pair |
| `'a😀b'`, `2` | `'a😀'` | `'a\ud83d'` | code unit splits the pair |
| `'a😀b😀c'`, `3` | `'a😀b'` | `'a😀'` | |
| `'ae\u0301a'`, `2` | `'ae'` | `'ae'` | combining mark is its own code point; grapheme units out of scope |
| `'🇫🇷🇷🇫'`, `1` | `'🇫'` | `'\ud83c'` | flag is two code points |
| `'\ud83dx'`, `1` | `'\ud83d'` | `'\ud83d'` | lone surrogate in input is kept, not created |

Out-of-contract `max` (same script). These are pinned so the doc does not claim a guard exists:

| Input | Result | Note |
|---|---|---|
| `'abc'`, `0` | `''` | |
| `'abc'`, `-1` | `'ab'` | `slice` counts from the end. Not "cut to max". |
| `'abc'`, `1.5` | `'a'` | `slice` truncates |
| `'abc'`, `NaN` | `''` | |
| `'abc'`, `Infinity` | `'abc'` | |
| `'abc'`, `'2'` | `'ab'` | coerced |
| `'abc'`, `undefined` | `'abc'` | `slice` treats it as "to the end" |
| `null`, `2` | `TypeError: text is not iterable` | thrown by the spread, same as `reverse` |

Reading: the code-point unit is the only one that keeps the output equal to the input for every `max >= length` case with astral characters. Code units fail row `'a😀'`, `2`: the input has two characters but three code units, so the code-unit form cuts it. The `max` rows show that `slice` semantics apply to `max`. The module does not define them.

Error semantics: non-string `text` throws the `TypeError` from the iterator protocol. Nothing is caught. Non-integer and negative `max` follow `slice`. No message is added.

Edge behaviour: an empty text returns `''`. A `max` of `0` returns `''`. A text with `max` or fewer characters returns the same string.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | Unit of "characters" | (a) code point: `[...text]`. (b) code unit: `text.slice(0, max)`. (c) grapheme: `Intl.Segmenter` | **(a) code point** | (b) breaks `'a😀'` at `max` 2 into a lone surrogate (pinned, the red test). (c) adds ICU and a second definition of "character" in one function. Trade-off: correct astral handling and one definition of a character, shared with `reverse` and `isPalindrome` -> (a). Basis: `reverse-text.md` D1 and `is-palindrome.md` D3 already pick code point for this module. The brief says to stay consistent. |
| D2 | Shape of the length check | (a) one expression: `[...text].slice(0, max).join('')`. (b) explicit branch: `[...text].length > max ? [...text].slice(0, max).join('') : text`. (c) early return with a named helper | **(a) one expression** | `slice` already returns the input when it is short enough, so (b) repeats the work with no new result. (c) adds a function with one caller. Trade-off: KISS and small functions -> (a). Basis: owner principles KISS/YAGNI and "small functions". The house shape is an expression body (`reverse`, `countWords`). |
| D3 | Guard for out-of-contract `max` (negative, `NaN`, non-integer, string, `undefined`) | (a) no guard; pin the `slice` results in this doc. (b) `Number.isInteger(max) && max >= 0` check that throws `RangeError`. (c) clamp `max` with `Math.max(0, Math.trunc(Number(max)))` | **(a) no guard** | No caller passes these values and the brief defines only a positive integer `max`. (b) and (c) add runtime checks with no caller. The house has no guards (`shout`, `reverse`, `countWords`, `capitalize`, `isPalindrome`). Trade-off: types over runtime checks, no speculative behaviour -> (a). Basis: owner principles "types over runtime checks" and YAGNI, plus the house pattern in `reverse-text.md` D2. |

## Test strategy

Unit tests in `test/text.test.js`, one `describe('truncate')` block placed after the `isPalindrome` block. Each case is a Given/When/Then `it` with AAA comments and `const sut = truncate`.

| Case | Input (`text`, `max`) | Expected | Role |
|---|---|---|---|
| Longer text is cut | `'a toy text'`, `5` | `'a toy'` | brief evidence; red driver |
| Shorter text is returned as is | `'toy'`, `5` | `'toy'` | brief evidence |
| Empty text | `''`, `3` | `''` | edge |
| Astral character at the cut, text is exactly `max` characters | `'a😀'`, `2` | `'a😀'` | D1: fails under code units (`'a\ud83d'`) |
| Astral character inside a longer text | `'a😀b'`, `2` | `'a😀'` | D1: keeps the pair whole when cutting |

No property test: the function has no parser or round-trip pair. Coverage: the one expression is covered by the first two cases; the astral cases cover D1.

Gate: `npm test` must pass before the commit.

## Out of scope

- Grapheme-aware truncation (`'ae\u0301a'`, `'🇫🇷'`): needs `Intl.Segmenter` and a second definition of "character". Not in the brief; same reason as `reverse-text.md` D1. Not tested, so the limit is documented, not enshrined.
- Ellipsis or any suffix on a cut text. The brief excludes it.
- Runtime guard for `max` (D3). Out-of-contract values follow `slice` and are pinned above, not tested.
- Other `BACKLOG.md` items (T-006). Separate runs.
- README and `.claude/workflow.md` edits: not needed for this function.
