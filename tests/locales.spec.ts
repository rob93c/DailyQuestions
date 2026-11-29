import { describe, expect, it } from 'vitest';
import english from '../src/locales/en.json';
import italian from '../src/locales/it.json';

const questionKeys = (questions: typeof english.questions) =>
  Object.entries(questions)
    .flatMap(([month, days]) => Object.keys(days).map((day) => `${month}.${day}`))
    .sort();

describe('question translations', () => {
  it('defines the same question dates in English and Italian', () => {
    expect(questionKeys(english.questions)).toEqual(questionKeys(italian.questions));
  });

  it('includes leap-day questions in the translation data', () => {
    const englishKeys = questionKeys(english.questions);
    const italianKeys = questionKeys(italian.questions);

    expect(englishKeys).toHaveLength(366);
    expect(italianKeys).toHaveLength(366);
  });

  it('contains a question for every date from January 1 through December 31', () => {
    const englishKeys = questionKeys(english.questions);
    const monthLengths = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    for (const [index, length] of monthLengths.entries()) {
      for (let day = 1; day <= length; day++) {
        expect(englishKeys).toContain(`${index + 1}.${day}`);
      }
    }
  });

  it('provides all UI strings in English and Italian', () => {
    const englishUiEntries = Object.entries(english).filter(([key]) => key !== 'questions');
    const italianUiEntries = Object.entries(italian).filter(([key]) => key !== 'questions');
    const englishUiKeys = englishUiEntries.map(([key]) => key).sort();
    const italianUiKeys = italianUiEntries.map(([key]) => key).sort();

    expect(italianUiKeys).toEqual(englishUiKeys);
    expect(englishUiEntries.every(([, value]) => typeof value === 'string' && value.length > 0)).toBe(true);
    expect(italianUiEntries.every(([, value]) => typeof value === 'string' && value.length > 0)).toBe(true);
  });
});
