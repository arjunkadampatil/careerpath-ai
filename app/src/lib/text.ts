export const STOPWORDS = new Set(
  `a about above across after again against all also am an and any are as at be because been before being below between both
  but by can could did do does doing down during each either etc few for from further had has have having he her here hers
  him his how i if in into is it its itself just me more most my myself no nor not now of off on once only or other our ours
  out over own per same she should so some such than that the their theirs them then there these they this those through to
  too under until up upon us very via was we well were what when where which while who whom why will with within without
  would you your yours yourself including include includes using use used work working strong good great excellent
  ability able experience experienced years year plus etc role team teams candidate candidates looking join company
  must should preferred required requirements responsibilities qualifications nice have will knowledge understanding
  engineer engineers developer developers familiarity familiar skills skill proficiency proficient hands-on new like across based`.split(/\s+/),
);

// Lowercase, unify dashes/quotes, collapse whitespace; used to compare skill terms.
export function normalizeTerm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[\s-]+/g, ' ')
    .trim();
}

export function cleanText(s: string): string {
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Word tokens that keep tech punctuation inside a word: c++, c#, node.js, ci/cd, .net
export function words(s: string): string[] {
  return s.toLowerCase().match(/\.?[a-z0-9][a-z0-9+#./'-]*/g)?.map((w) => w.replace(/[./'-]+$/, '')) ?? [];
}

export function wordCount(s: string): number {
  return s.match(/\S+/g)?.length ?? 0;
}

// Very light stemmer: enough to match "developed"/"developing"/"develops" and plurals.
export function stem(w: string): string {
  if (w.length <= 4 || /[+#.]/.test(w)) return w;
  return w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '');
}

export function contentTerms(s: string): string[] {
  return words(s).filter((w) => w.length > 1 && !STOPWORDS.has(w) && !/^\d+$/.test(w)).map(stem);
}

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function sentences(s: string): string[] {
  return s
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((x) => x.replace(/^[\s•·▪●◦*\-–—>]+/, '').trim())
    .filter((x) => x.length > 0);
}
