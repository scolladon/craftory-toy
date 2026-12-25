export const shout = (text) => `${text.toUpperCase()}!`;
export const reverse = (text) => [...text].reverse().join('');
export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
export const capitalize = (text) => text.replace(/\p{L}/u, (letter) => letter.toUpperCase());
export const isPalindrome = (text) => text === reverse(text);
export const truncate = (text, max) => [...text].slice(0, max).join('');
export const countVowels = (text) => text.match(/[aeiou]/gi)?.length ?? 0;
