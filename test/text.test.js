import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { capitalize, countVowels, countWords, isPalindrome, reverse, shout, truncate } from '../src/text.js';

describe('shout', () => {
  it('Given a word, When shouted, Then it is upper case and ends with a bang', () => {
    // Arrange
    const sut = shout;

    // Act
    const result = sut('toy');

    // Assert
    assert.equal(result, 'TOY!');
  });
});

describe('reverse', () => {
  it('Given a word, When reversed, Then its characters are in reverse order', () => {
    // Arrange
    const sut = reverse;

    // Act
    const result = sut('toy');

    // Assert
    assert.equal(result, 'yot');
  });

  it('Given an empty string, When reversed, Then the result is an empty string', () => {
    // Arrange
    const sut = reverse;

    // Act
    const result = sut('');

    // Assert
    assert.equal(result, '');
  });

  it('Given a character outside the Basic Multilingual Plane, When reversed, Then the surrogate pair stays whole', () => {
    // Arrange
    const sut = reverse;

    // Act
    const result = sut('a😀b');

    // Assert
    assert.equal(result, 'b😀a');
  });
});

describe('countWords', () => {
  it('Given words separated by single spaces, When counted, Then each word is counted', () => {
    // Arrange
    const sut = countWords;

    // Act
    const result = sut('a toy text');

    // Assert
    assert.equal(result, 3);
  });

  it('Given an empty string, When counted, Then the result is zero', () => {
    // Arrange
    const sut = countWords;

    // Act
    const result = sut('');

    // Assert
    assert.equal(result, 0);
  });

  it('Given extra spaces around and between words, When counted, Then only the words are counted', () => {
    // Arrange
    const sut = countWords;

    // Act
    const result = sut('  a   b ');

    // Assert
    assert.equal(result, 2);
  });

  it('Given tabs and newlines between words, When counted, Then each run of non-whitespace is one word', () => {
    // Arrange
    const sut = countWords;

    // Act
    const result = sut('a\tb\nc');

    // Assert
    assert.equal(result, 3);
  });
});

describe('capitalize', () => {
  it('Given a word, When capitalized, Then its first letter is upper case', () => {
    // Arrange
    const sut = capitalize;

    // Act
    const result = sut('toy');

    // Assert
    assert.equal(result, 'Toy');
  });

  it('Given an empty string, When capitalized, Then the result is an empty string', () => {
    // Arrange
    const sut = capitalize;

    // Act
    const result = sut('');

    // Assert
    assert.equal(result, '');
  });

  it('Given a multi-word text, When capitalized, Then only the first letter changes', () => {
    // Arrange
    const sut = capitalize;

    // Act
    const result = sut('toy text');

    // Assert
    assert.equal(result, 'Toy text');
  });

  it('Given a leading space before a word, When capitalized, Then the first letter after the space is upper case', () => {
    // Arrange
    const sut = capitalize;

    // Act
    const result = sut(' toy');

    // Assert
    assert.equal(result, ' Toy');
  });

  it('Given a letter outside the Basic Multilingual Plane first, When capitalized, Then the whole letter is upper cased', () => {
    // Arrange
    const sut = capitalize;

    // Act
    const result = sut('𐐨ther');

    // Assert
    assert.equal(result, '𐐀ther');
  });
});

describe('isPalindrome', () => {
  it('Given a palindrome word, When checked, Then the result is true', () => {
    // Arrange
    const sut = isPalindrome;

    // Act
    const result = sut('level');

    // Assert
    assert.equal(result, true);
  });

  it('Given a word that is not a palindrome, When checked, Then the result is false', () => {
    // Arrange
    const sut = isPalindrome;

    // Act
    const result = sut('toy');

    // Assert
    assert.equal(result, false);
  });

  it('Given an empty string, When checked, Then the result is true', () => {
    // Arrange
    const sut = isPalindrome;

    // Act
    const result = sut('');

    // Assert
    assert.equal(result, true);
  });

  it('Given a word with a capital letter, When checked, Then the result is false', () => {
    // Arrange
    const sut = isPalindrome;

    // Act
    const result = sut('Level');

    // Assert
    assert.equal(result, false);
  });

  it('Given a palindrome with a character outside the Basic Multilingual Plane, When checked, Then the result is true', () => {
    // Arrange
    const sut = isPalindrome;

    // Act
    const result = sut('a😀a');

    // Assert
    assert.equal(result, true);
  });
});

describe('truncate', () => {
  it('Given a text longer than max, When truncated, Then only the first max characters are kept', () => {
    // Arrange
    const sut = truncate;

    // Act
    const result = sut('a toy text', 5);

    // Assert
    assert.equal(result, 'a toy');
  });

  it('Given a text shorter than max, When truncated, Then the text is returned as is', () => {
    // Arrange
    const sut = truncate;

    // Act
    const result = sut('toy', 5);

    // Assert
    assert.equal(result, 'toy');
  });

  it('Given an empty string, When truncated, Then the result is an empty string', () => {
    // Arrange
    const sut = truncate;

    // Act
    const result = sut('', 3);

    // Assert
    assert.equal(result, '');
  });

  it('Given a character outside the Basic Multilingual Plane at the cut, When truncated, Then the surrogate pair stays whole', () => {
    // Arrange
    const sut = truncate;

    // Act
    const result = sut('a😀', 2);

    // Assert
    assert.equal(result, 'a😀');
  });

  it('Given a character outside the Basic Multilingual Plane inside a longer text, When truncated, Then the surrogate pair is kept whole', () => {
    // Arrange
    const sut = truncate;

    // Act
    const result = sut('a😀b', 2);

    // Assert
    assert.equal(result, 'a😀');
  });
});

describe('countVowels', () => {
  it('Given a text with vowels and consonants, When counted, Then each vowel is counted', () => {
    // Arrange
    const sut = countVowels;

    // Act
    const result = sut('a toy text');

    // Assert
    assert.equal(result, 3);
  });

  it('Given an empty string, When counted, Then the result is zero', () => {
    // Arrange
    const sut = countVowels;

    // Act
    const result = sut('');

    // Assert
    assert.equal(result, 0);
  });

  it('Given upper case vowels, When counted, Then each one is counted', () => {
    // Arrange
    const sut = countVowels;

    // Act
    const result = sut('AEIOU');

    // Assert
    assert.equal(result, 5);
  });
});
