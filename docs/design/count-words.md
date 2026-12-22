# Design — count-words

> Brief: `countWords(text)` exported from `src/text.js` returns the number of words in a text. A word is a run of characters with no whitespace (T-002).
> Status: draft → self-reviewed ×1 → accepted

## Context

- `src/text.js` holds `shout` and `reverse`, both named arrow exports with an expression body and no guards.
- `test/text.test.js` uses `node:test`, `describe`/`it`, Given/When/Then titles, AAA comments, and `const sut = <fn>`.
- Gate: `npm test` (`node --test`), Node `>=22`, no dependencies.
- `BACKLOG.md` T-002 evidence: `countWords('a toy text')` is `3`; `countWords('')` is `0`; `countWords('  a   b ')` is `2`.
- `docs/design/reverse-text.md` is the house shape for this doc.
- No `DOCTRINE.md` and no rulings file exist in this repo. Nothing else constrains this design.

## Requirements

1. `countWords` is a named export of `src/text.js`, declared as `export const countWords = (text) => ...`.
2. `countWords('a toy text')` returns `3`.
3. `countWords('')` returns `0`.
4. `countWords('  a   b ')` returns `2`.
5. Any run of whitespace separates words, including a tab or a newline. Leading and trailing whitespace adds no word.
6. No new dependency. No change to `shout`, `reverse`, or `package.json`.

## Design

Signature and shape:

```js
export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
```

`match` with the global flag returns every run of non-whitespace, or `null` when there is none. `?.length` reads the count. `?? 0` maps the `null` case, which is the empty and all-whitespace input, to `0`. The function has no branch and no early return.

Pinned behaviour (Node v22.22.3, probes run in a `mktemp` directory outside the repo).

Three ways to count words were compared:

| Input | `split(' ').filter(Boolean)` | `split(/\s+/)` after `trim()` | `match(/\S+/g)` |
|---|---|---|---|
| `a toy text` | 3 | 3 | 3 |
| `''` | 0 | 0 | 0 |
| `'   '` (spaces only) | 0 | 0 | 0 |
| `'  a   b '` | 2 | 2 | 2 |
| `'a\tb\nc'` (tab, newline) | **1** | 3 | 3 |
| `'a\r\nb'` (CRLF) | **1** | 2 | 2 |
| `'a😀 b'` (astral, then space) | 2 | 2 | 2 |

Reading: `split(' ')` only sees the space character, so it merges words that a tab or newline separates. It is rejected. The regex forms agree on every row.

Whitespace set, `\S+` (JS `\s`) against an ASCII-only class `[^ \t\n\r\f\v]+`:

| Input | `\S+` (JS `\s`) | ASCII class |
|---|---|---|
| `a\u00A0b` (NBSP) | 2 | 1 |
| `a\uFEFFb` (BOM) | 2 | 1 |
| `a\u200Bb` (zero-width space) | 1 | 1 |
| `a\tb` (tab) | 2 | 2 |

Reading: JS `\s` treats NBSP and BOM as whitespace. The ASCII class does not. Zero-width space is not whitespace in either form, so it joins its neighbours in both. The brief says "no whitespace" without a set. JS `\s` is the platform's own definition, so the code needs no character list.

Non-string input (same script):

| Input | Result |
|---|---|
| `undefined` | `TypeError: Cannot read properties of undefined (reading 'match')` |
| `null` | `TypeError: Cannot read properties of null (reading 'match')` |
| `42` | `TypeError: text.match is not a function` |

Error semantics: non-string input throws a `TypeError` from the property access. No message is added and nothing is caught. The `?.` only guards the result of `match`, never the input.

Edge behaviour: an empty string, or a string of only whitespace, returns `0`. A single word returns `1`.

## Decision candidates

| # | Choice | Alternatives (≤3) | Recommendation | Why |
|---|---|---|---|---|
| D1 | What separates words | (a) `text.split(' ').filter(Boolean)`: space only. (b) `text.match(/\S+/g)`: JS whitespace set. (c) `text.match(/[^ \t\n\r\f\v]+/g)`: ASCII whitespace only | **(b) `\S+`** | (a) miscounts a tab or newline, as pinned (`'a\tb\nc'` gives 1, not 3). (c) counts NBSP and BOM inside a word, which a reader would call a space. (b) uses the platform's own whitespace definition in one token and needs no character list. |
| D2 | Non-string input | (a) no guard, let the property access throw. (b) explicit `typeof text !== 'string'` check that throws `TypeError`. (c) coerce with `String(text)` | **(a) no guard** | Matches `shout` and `reverse`, which have no guard. The house rule is types over runtime checks. Coercion would count `'undefined'` as one word, a silent wrong answer. A guard has no caller that passes non-strings. |
| D3 | Empty-match handling | (a) `?? 0` on the `match` result. (b) `text.trim() === '' ? 0 : …` branch. (c) `reduce` over a split array | **(a) `?? 0`** | (a) is one expression and has no branch, so it matches the one-expression style of the file. (b) adds a branch the expression already covers. (c) needs a split first and so reintroduces the choice in D1. |

D3 is an internal choice. The brief fixes the outputs, so it is listed for the record. D2 and D1 are the choices that change behaviour.

## Test strategy

Unit tests in `test/text.test.js`, added after the `reverse` suite. One `describe('countWords')` block, each case a Given/When/Then `it` with AAA comments and `const sut = countWords`.

| Case | Input | Expected |
|---|---|---|
| Words separated by single spaces | `'a toy text'` | `3` |
| Empty | `''` | `0` |
| Extra spaces around and between words | `'  a   b '` | `2` |
| Tab and newline separators | `'a\tb\nc'` | `3` |

The tab and newline case guards D1. It fails under `split(' ')`, so it is the red test that drives the implementation. The three brief cases are the evidence in `BACKLOG.md`.

No property test: the function has no parser or round-trip pair. Coverage: the single expression is covered by the brief cases, and the tab/newline case covers the reason for the choice.

Gate: `npm test` must pass before the commit.

## Out of scope

- Unicode-aware word boundaries (`Intl.Segmenter` with `granularity: 'word'`): adds ICU for a toy, and the brief defines a word by whitespace, not by linguistics.
- Runtime type guard for non-string input: no caller passes one; D2 recommends against it.
- Counting NBSP or BOM as separators: JS `\s` is kept as the whitespace set (D1). A different set would need its own brief.
- Any other item in `BACKLOG.md` (T-001, T-003 to T-005): separate runs, separate PRs.
- README and `.claude/workflow.md` edits: not needed for this function.
