import { contentTerms } from './text';

export type Vector = Map<string, number>;

export function termFrequencies(text: string): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of contentTerms(text)) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

// Smoothed inverse document frequency over a corpus of documents.
export function idf(corpus: string[]): (term: string) => number {
  const df = new Map<string, number>();
  for (const doc of corpus) for (const t of new Set(contentTerms(doc))) df.set(t, (df.get(t) ?? 0) + 1);
  const n = corpus.length;
  return (term) => Math.log((n + 1) / ((df.get(term) ?? 0) + 1)) + 1;
}

// Sublinear TF (1 + log tf) times IDF, L2-normalised.
export function tfidfVector(text: string, idfOf: (t: string) => number): Vector {
  const v: Vector = new Map();
  for (const [t, f] of termFrequencies(text)) v.set(t, (1 + Math.log(f)) * idfOf(t));
  const norm = Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0)) || 1;
  for (const [t, x] of v) v.set(t, x / norm);
  return v;
}

export function cosine(a: Vector, b: Vector): number {
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [t, x] of small) dot += x * (large.get(t) ?? 0);
  return dot;
}

export function topTerms(v: Vector, n: number): Array<[string, number]> {
  return [...v].sort((x, y) => y[1] - x[1]).slice(0, n);
}
