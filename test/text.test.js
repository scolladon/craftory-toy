import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { countWords, reverse, shout } from '../src/text.js';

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
