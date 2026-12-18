import { describe, expect, it } from 'vitest';
import { cosine, idf, termFrequencies, tfidfVector, topTerms } from './tfidf';

describe('tfidf', () => {
  const corpus = ['python data pipelines', 'react frontend components', 'python machine learning models'];
  const idfOf = idf(corpus);

  it('gives rarer terms a higher idf', () => {
    expect(idfOf('react')).toBeGreaterThan(idfOf('python'));
    expect(idfOf('unseen')).toBeGreaterThan(idfOf('react'));
  });

  it('builds unit-length vectors', () => {
    const v = tfidfVector('python data', idfOf);
    expect(Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0))).toBeCloseTo(1);
    expect(topTerms(v, 1)[0][0]).toBe('data');
  });

  it('cosine is 1 for identical texts and 0 for disjoint ones', () => {
    expect(cosine(tfidfVector('react components', idfOf), tfidfVector('react components', idfOf))).toBeCloseTo(1);
    expect(cosine(tfidfVector('react components', idfOf), tfidfVector('python pipelines', idfOf))).toBe(0);
  });

  it('counts stemmed term frequencies', () => {
    expect(termFrequencies('Deployed models; deploying model').get('model')).toBe(2);
  });
});
