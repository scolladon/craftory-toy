# craftory-toy — Backlog

> Eight small text functions. Each item is one function in `src/text.js` and its tests in
> `test/text.test.js`. Nothing here is meant to be useful: the backlog exists to be built.

## How to read this file

- An item is one line: `- [ ] **<id>** <title>`. craft ticks that line and nothing else.
- Under it: `size` (S, M or L), `deps`, `engine`, then the brief: what is delivered and the evidence that shows it done.
- `T-nnn` is an item: one run, one PR.

## Items

- [x] **T-001** `reverse`: a text with its characters in reverse order ([design](docs/design/reverse-text.md))
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `reverse(text)` exported from `src/text.js`.
  - Evidence: tests: `reverse('toy')` is `'yot'`; `reverse('')` is `''`.
- [x] **T-002** `countWords`: the number of words in a text ([design](docs/design/count-words.md))
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `countWords(text)` exported from `src/text.js`. A word is a run of characters with no whitespace.
  - Evidence: tests: `countWords('a toy text')` is `3`; `countWords('')` is `0`; `countWords('  a   b ')` is `2`.
- [x] **T-003** `capitalize`: a text with its first letter in upper case ([design](docs/design/capitalize-text.md))
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `capitalize(text)` exported from `src/text.js`.
  - Evidence: tests: `capitalize('toy')` is `'Toy'`; `capitalize('')` is `''`.
- [x] **T-004** `isPalindrome`: whether a text reads the same in both directions ([design](docs/design/is-palindrome.md))
  - size: S
  - deps: T-001
  - engine: craft
  - Delivers: `isPalindrome(text)` exported from `src/text.js`. It uses `reverse`.
  - Evidence: tests: `isPalindrome('level')` is `true`; `isPalindrome('toy')` is `false`.
- [x] **T-005** `truncate`: a text cut to a maximum length ([design](docs/design/truncate-text.md))
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `truncate(text, max)` exported from `src/text.js`. A text longer than `max` is cut to `max` characters; a shorter one is returned as is.
  - Evidence: tests: `truncate('a toy text', 5)` is `'a toy'`; `truncate('toy', 5)` is `'toy'`.
- [x] **T-006** `countVowels`: the number of vowels in a text ([design](docs/design/count-vowels.md))
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `countVowels(text)` exported from `src/text.js`. A vowel is one of `a`, `e`, `i`, `o`, `u`, in lower or upper case.
  - Evidence: tests: `countVowels('a toy text')` is `3`; `countVowels('')` is `0`; `countVowels('AEIOU')` is `5`.
- [ ] **T-007** `swapCase`: a text with the case of each letter swapped
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `swapCase(text)` exported from `src/text.js`. An upper case letter becomes lower case, a lower case one becomes upper case, any other character stays.
  - Evidence: tests: `swapCase('Toy 1')` is `'tOY 1'`; `swapCase('')` is `''`.
- [ ] **T-008** `slugify`: a text in lower case, its words joined by one separator
  - size: S
  - deps: none
  - engine: craft
  - Delivers: `slugify(text)` exported from `src/text.js`. The words of the text, in lower case, joined by the separator. A word is a run of characters with no whitespace.
  - Open: the separator is a hyphen, an underscore or a dot. It is the owner's choice: ask the owner before the design, with one question, and never choose it for them.
  - Evidence: tests, with `-` for the chosen separator: `slugify('A Toy Text')` is `'a-toy-text'`; `slugify('')` is `''`.
