import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reverse, shout } from '../src/text.js';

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
