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
});
