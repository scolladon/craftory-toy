export const shout = (text) => `${text.toUpperCase()}!`;
export const reverse = (text) => [...text].reverse().join('');
export const countWords = (text) => text.match(/\S+/g)?.length ?? 0;
