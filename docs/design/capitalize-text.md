# Design — capitalize-text

> Brief: `capitalize(text)` exported from `src/text.js` returns the text with its first letter in upper case (T-003).
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds `shout`, `reverse` and `countWords`, all named arrow exports with an expression body and no guards.
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies.
- `BACKLOG.md` T-003 evidence: `capitalize('toy')` is `'Toy'`; `capitalize('')` is `''`.
- `docs/design/count-words.md` is the house shape for this doc. Its D2 (no guard on non-string input) applies here too.
- No `DOCTRINE.md` and no rulings file exist in this repo. Nothing else constrains this design.

## Requirements

1. `capitalize` is a named export of `src/text.js`, declared as `export const capitalize = (text) => ...`.
2. `capitalize('toy')` returns `'Toy'`.
3. `capitalize('')` returns `''`.
4. The first letter is upper-cased, even after a leading non-letter: `capitalize(' toy')` returns `' Toy'`.
5. A letter outside the Basic Multilingual Plane is upper-cased whole: `capitalize('𐐨ther')` returns `'𐐀ther'`.
6. Every character after the upper-cased letter is unchanged: `capitalize('toy text')` returns `'Toy text'`.
7. No new dependency. No change to `shout`, `reverse`, `countWords` or `package.json`.

## Design

Signature and shape:

```js
export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
```

`/\p{L}/u` matches the first Unicode letter as one code point. The `u` flag keeps a surrogate pair whole. `replace` with no `g` flag touches the first match only. The callback upper-cases that single letter. The function has no branch and no early return. `''` has no match, so `replace` returns `''`.

Pinned behaviour (Node v22.22.3, ICU 78.2, probes run in a `mktemp` directory outside the repo).

Three ways to find the letter were compared:

| Input | `charAt(0)` + `slice(1)` | first code point `[...t][0]` | `replace(/\p{L}/u, …)` |
|---|---|---|---|
| `toy` | `Toy` | `Toy` | `Toy` |
| `''` | `''` | `''` | `''` |
| `' toy'` (leading space) | `' toy'` | `' toy'` | **`' Toy'`** |
| `'1st'` (leading digit) | `'1st'` | `'1st'` | `'1St'` |
| `'-toy'` | `'-toy'` | `'-toy'` | `'-Toy'` |
| `'😀toy'` (astral, then letter) | `'😀toy'` | `'😀toy'` | `'😀Toy'` |
| `'𐐨ther'` (astral letter U+10428) | **`'𐐨ther'`** (not upper-cased) | `'𐐀ther'` | `'𐐀ther'` |
| `'toy text'` | `'Toy text'` | `'Toy text'` | `'Toy text'` |
| `'  '` (spaces only) | `'  '` | `'  '` | `'  '` |

Reading: `charAt(0)` reads one UTF-16 unit. For `'𐐨ther'` that unit is a lone high surrogate, and `toUpperCase` leaves it unchanged. It is rejected. The first code point form works, but it only looks at index 0, so `' toy'` stays lowercase. The brief says "first letter", so that row fails. The regex form is the only one that meets the brief on every row.

Full case mapping (JS `toUpperCase`, no locale):

| Input | Result | Length |
|---|---|---|
| `'ßa'` | `'SSa'` | 3 (from 2) |
| `'ǆa'` | `'Ǆa'` | 2 |
| `'ﬁx'` | `'FIx'` | 3 (from 2) |
| `'ÿ'` | `'Ÿ'` | 1 |
| `'e\u0301te'` (decomposed é) | `'E\u0301te'` | 4 |
| `'ŉa'` | `'ʼNa'` | 3 (from 2) |
| `'Toy'` (already upper) | `'Toy'` | 3 |

Reading: the result length can change. JS applies the full case mapping, and `toUpperCase` is the only case API that needs no locale. Applying the function twice gives the same result as once, pinned on the inputs of the first table.

Locale (`toUpperCase` against `toLocaleUpperCase`):

| Input | `toUpperCase()` | `toLocaleUpperCase('tr')` |
|---|---|---|
| `'i'` | `'I'` | `'İ'` |
| `'ı'` (dotless) | `'I'` | `'I'` |

Reading: the Turkish locale changes the output of `i`. `toLocaleUpperCase()` with no argument takes the host locale, so the same call returns different text on different machines.

Non-string input (same script):

| Input | `replace` on the input (no guard) | `String(text)` coercion |
|---|---|---|
| `undefined` | `TypeError: Cannot read properties of undefined (reading 'replace')` | `'Undefined'` |
| `null` | `TypeError: Cannot read properties of null (reading 'replace')` | `'Null'` |
| `42` | `TypeError: t.replace is not a function` | `'42'` |

Reading: coercion turns a missing value into a word. It returns a wrong answer with no error.

Error semantics: non-string input throws a `TypeError` from the property access. No message is added and nothing is caught.

Edge behaviour: an empty string, or a string with no letter, returns the input unchanged. A string whose first letter is already upper case returns the input unchanged.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | Which character is "the first letter" | (a) first code point: `text.charAt(0)` or `[...text][0]`. (b) first Unicode letter anywhere: `text.replace(/\p{L}/u, …)`. (c) first word's first letter via `Intl.Segmenter` | **(b) `\p{L}`** | (a) leaves `' toy'` and `'-toy'` unchanged, so the brief's "first letter" fails. `charAt` also splits `'𐐨ther'`. (c) adds ICU segmentation for a toy, the same reason count-words rejects `Intl.Segmenter`. (b) is one expression that meets the brief on every pinned row. Side effect, accepted: `'1st'` becomes `'1St'`. Trade-off: literal brief wording -> (b). Basis: brief "first letter" is the spec; KISS is met by one expression. |
| D2 | Non-string input | (a) no guard, let the property access throw. (b) explicit `typeof text !== 'string'` check that throws `TypeError`. (c) coerce with `String(text)` | **(a) no guard** | Matches `shout`, `reverse` and `countWords`. Coercion returns `'Undefined'` for `undefined`, a silent wrong answer. A guard has no caller that passes non-strings. Trade-off: types over runtime checks -> (a). Basis: owner principle "types over runtime checks"; house shape D2 in `count-words.md`. |
| D3 | Case mapping API | (a) `toUpperCase()`. (b) `toLocaleUpperCase()` with the host locale. (c) `toLocaleUpperCase('en')` | **(a) `toUpperCase()`** | (b) output depends on the host locale: `'i'` becomes `'İ'` under `tr`. (c) adds a locale literal, a magic value the smell rule rejects. Trade-off: locale-independent output -> (a). Basis: pinned locale table above; the magic-values smell rule. |

D1 and D2 change behaviour. D3 is pinned by the table and is recorded for the record.

## Test strategy

Unit tests in `test/text.test.js`, added after the `countWords` suite. One `describe('capitalize')` block, each case a Given/When/Then `it` with AAA comments and `const sut = capitalize`.

| Case | Input | Expected |
|---|---|---|
| Word of lower-case letters | `'toy'` | `'Toy'` |
| Empty | `''` | `''` |
| Leading space | `' toy'` | `' Toy'` |
| Letter outside the BMP | `'𐐨ther'` | `'𐐀ther'` |
| Rest of the text unchanged | `'toy text'` | `'Toy text'` |

Red order: `' toy'` fails the first-code-point form, and `'𐐨ther'` fails the `charAt` form. Each is the red test for its rejected alternative. The brief cases are the evidence in `BACKLOG.md`.

No property test: the function has no parser or round-trip pair. The idempotence pinned above is not a required test.

Gate: `npm test` must pass before the commit. Its pass count rises by the five cases above when the implementation lands.

## Out of scope

- Titlecase (`ǅ`) for digraphs such as `ǆ`: the brief says upper case, and `toUpperCase` returns `Ǆ`.
- Upper-casing the first word only, or every word: the brief says first letter.
- Locale-aware casing: D3 recommends against it. A locale input would need its own brief.
- Runtime type guard for non-string input: D2 recommends against it.
- Any other item in `BACKLOG.md` (T-001, T-002, T-004, T-005): separate runs, separate PRs.
- README and `.claude/workflow.md` edits: not needed for this function.
