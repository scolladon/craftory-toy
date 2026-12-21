# Design — reverse-text

> Brief: `reverse(text)` exported from `src/text.js` returns the text with its characters in reverse order (T-001).
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds one export: `export const shout = (text) => \`${text.toUpperCase()}!\`;`. Named arrow export, expression body, no guards.
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies.
- `BACKLOG.md` T-001: evidence is `reverse('toy')` is `'yot'` and `reverse('')` is `''`.

## Requirements

1. `reverse` is a named export of `src/text.js`, declared as `export const reverse = (text) => ...`.
2. `reverse('toy')` returns `'yot'`.
3. `reverse('')` returns `''`.
4. A character outside the Basic Multilingual Plane (for example an emoji) is not split: `reverse('a😀b')` returns `'b😀a'`.
5. No new dependency. No change to `shout` or to `package.json`.

## Design

Signature and shape:

```js
export const reverse = (text) => [...text].reverse().join('');
```

`[...text]` iterates the string by code point. `reverse()` and `join('')` are pure. The function has no branch, so no early return is needed.

Pinned behaviour (Node v22.22.3, run in a throwaway script outside the repo). Three ways to split a string were compared:

| Input | `split('')` (code unit) | `[...t]` (code point) | `Intl.Segmenter` (grapheme) |
|---|---|---|---|
| `toy` | `yot` | `yot` | `yot` |
| `''` | `''` | `''` | `''` |
| `été` | `été` | `été` | `été` |
| `a😀b` | `b\ude00\ud83da` (broken pair) | `b😀a` | `b😀a` |
| `e\u0301x` (e + combining acute, then x) | `x́e` | `x́e` (mark moves onto x) | `xé` |
| `🇫🇷` (flag) | `\uddf7🇫\ud83c` (broken) | `🇷🇫` (regional indicators swapped) | `🇫🇷` |
| `👨‍👩‍👧` (ZWJ family) | broken | `👧‍👩‍👨` | `👨‍👩‍👧` |

Non-string input (same script):

| Input | Result |
|---|---|
| `undefined`, `null`, `123` | `TypeError: text is not iterable` |
| `['a', 'b']` | `'ba'` (no error) |

Reading of the matrix: `split('')` corrupts any astral character, so it is rejected. The code-point form fixes that and is the simplest correct form. Only the grapheme form keeps combining marks and flags intact.

Error semantics: non-string input throws a `TypeError` from the iterator protocol. No message is added and nothing is caught.

Edge behaviour: an empty string returns an empty string. A one-character string returns itself.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | Unit of a "character" | (a) `text.split('')`: code unit. (b) `[...text]`: code point. (c) `Intl.Segmenter` grapheme clusters | **(b) code point** | (a) breaks `a😀b` into lone surrogates (pinned). (c) keeps flags and combining marks whole but needs ICU and about three more lines. The brief asks for a toy text function with no dependency. (b) is correct for every BMP and astral letter and costs one expression. |
| D2 | Non-string input | (a) no guard, let the iterator throw. (b) explicit `typeof text !== 'string'` check that throws `TypeError`. (c) coerce with `String(text)` | **(a) no guard** | Matches `shout`, which has no guard. The house rule is types over runtime checks. The only silent case is an array, which is out of contract. A guard for it would be a runtime check with no caller. |
| D3 | Export form | (a) `export const reverse = (text) => ...`. (b) `export function reverse(text) {...}`. (c) default export | **(a) named const arrow** | Matches the existing `shout` export and the `sut` import style in the test. Pre-decided by the house pattern; listed for the record. |

## Test strategy

Unit tests in `test/text.test.js`, added beside the `shout` suite. One `describe('reverse')` block, each case a Given/When/Then `it` with AAA comments and `const sut = reverse`.

| Case | Input | Expected |
|---|---|---|
| Word | `'toy'` | `'yot'` |
| Empty | `''` | `''` |
| Astral character | `'a😀b'` | `'b😀a'` |

The astral case guards D1. It fails under `split('')`, so it is the red test that drives the implementation. No property test: the function has no parser or round-trip pair. Coverage: the single expression is covered by the word case; the astral case covers the reason for the choice.

Gate: `npm test` must pass before the commit.

## Out of scope

- Grapheme-aware reversal (`Intl.Segmenter`): adds ICU use for a toy; combining marks and flags reverse per code point, as pinned in the Design table.
- Runtime type guard for non-string input: no caller passes one; D2 recommends against it.
- Any other item in `BACKLOG.md` (T-002 to T-005): separate runs, separate PRs.
- README and `.claude/workflow.md` edits: not needed for this function.
