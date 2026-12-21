import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { shout } from '../src/text.js';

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
