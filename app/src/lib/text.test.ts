import { describe, expect, it } from 'vitest';
import { cleanText, contentTerms, normalizeTerm, sentences, stem, wordCount, words } from './text';

describe('text helpers', () => {
  it('keeps tech punctuation inside words', () => {
    expect(words('Built C++ and C# apps with Node.js, CI/CD and .NET.')).toEqual(['built', 'c++', 'and', 'c#', 'apps', 'with', 'node.js', 'ci/cd', 'and', '.net']);
  });

  it('normalises terms for comparison', () => {
    expect(normalizeTerm('  Node–JS ')).toBe('node js');
    expect(normalizeTerm('Machine   Learning')).toBe('machine learning');
  });

  it('stems lightly and leaves short or symbolic words alone', () => {
    expect(stem('developed')).toBe('develop');
    expect(stem('libraries')).toBe('library');
    expect(stem('apis')).toBe('apis');
    expect(stem('node.js')).toBe('node.js');
  });

  it('drops stopwords and numbers from content terms', () => {
    expect(contentTerms('We are looking for 3 engineers with strong Python skills')).toEqual(['python']);
  });

  it('cleans whitespace, quotes and dashes', () => {
    expect(cleanText('a\r\n\u00a0b\t\tc \u2014 “d”\n\n\n\ne')).toBe('a\n b c - "d"\n\ne');
  });

  it('counts words and splits sentences and bullets', () => {
    expect(wordCount(' one two  three ')).toBe(3);
    expect(sentences('• First point. Second point\n- third')).toEqual(['First point.', 'Second point', 'third']);
  });
});
