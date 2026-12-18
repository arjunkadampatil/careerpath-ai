import { wordCount } from './text';

export type IssueKind = 'no-metric' | 'weak-verb' | 'too-long' | 'too-short' | 'passive' | 'first-person' | 'filler';

export interface Issue { kind: IssueKind; message: string }
export interface BulletReview { text: string; issues: Issue[]; suggestion: string; score: number }

const WEAK_STARTS: Array<[RegExp, string[]]> = [
  [/^(was |were )?responsible for\b/i, ['Led', 'Owned', 'Managed']],
  [/^worked (on|with|in)\b/i, ['Built', 'Developed', 'Implemented']],
  [/^(helped|assisted|aided|supported)( (in|with|to))?\b/i, ['Contributed to', 'Co-built', 'Partnered on']],
  [/^(was )?involved in\b/i, ['Drove', 'Delivered', 'Contributed to']],
  [/^participated in\b/i, ['Contributed to', 'Collaborated on', 'Delivered']],
  [/^(handled|dealt with)\b/i, ['Managed', 'Resolved', 'Ran']],
  [/^(did|made|done)\b/i, ['Built', 'Created', 'Produced']],
  [/^(tasked with|in charge of)\b/i, ['Led', 'Owned', 'Directed']],
  [/^(learned|learnt|studied|got exposure to)\b/i, ['Applied', 'Used', 'Implemented']],
  [/^(was|were|am|is) /i, ['Built', 'Delivered', 'Achieved']],
];

const FILLER = /\b(various|several|many|a lot of|lots of|etc\.?|successfully|effectively|efficiently|basically|really|very|things|stuff)\b/i;
const PASSIVE = /\b(was|were|been|being|is|are)\s+(\w+ed|built|done|made|written|given|taken|shown|led|run)\b/i;
const FIRST_PERSON = /\b(I|me|my|we|our)\b/;
const METRIC = /(\d|%|\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|double[sd]?|triple[sd]?|half|hundreds?|thousands?|millions?)\b)/i;

export const MAX_WORDS = 32;
export const MAX_CHARS = 200;
export const MIN_WORDS = 6;

// Rule-based review of one resume bullet. Score starts at 100 and loses points per issue.
export function reviewBullet(text: string): BulletReview {
  const t = text.trim().replace(/\s+/g, ' ');
  const issues: Issue[] = [];
  const n = wordCount(t);
  const weak = WEAK_STARTS.find(([re]) => re.test(t));

  if (weak) issues.push({ kind: 'weak-verb', message: `Starts with a weak phrase. Lead with an action verb such as ${weak[1].map((v) => `"${v}"`).join(', ')}.` });
  if (!METRIC.test(t)) issues.push({ kind: 'no-metric', message: 'No number. Add scale or impact: users, %, time saved, requests/sec, team size.' });
  if (n > MAX_WORDS || t.length > MAX_CHARS) issues.push({ kind: 'too-long', message: `${n} words. Keep bullets to one or two lines (under ${MAX_WORDS} words); split or cut detail.` });
  if (n < MIN_WORDS) issues.push({ kind: 'too-short', message: 'Very short. Say what you did, how, and what changed because of it.' });
  if (!weak && PASSIVE.test(t)) issues.push({ kind: 'passive', message: 'Passive voice hides who did the work. Rewrite with you as the subject.' });
  if (FIRST_PERSON.test(t)) issues.push({ kind: 'first-person', message: 'Drop "I/my/we": resume bullets are written without pronouns.' });
  if (FILLER.test(t)) issues.push({ kind: 'filler', message: `Filler word "${t.match(FILLER)![0]}". Replace it with something specific.` });

  const penalty: Record<IssueKind, number> = { 'no-metric': 30, 'weak-verb': 25, 'too-long': 20, 'too-short': 20, passive: 15, 'first-person': 10, filler: 10 };
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + penalty[i.kind], 0));
  return { text: t, issues, suggestion: suggest(t, weak?.[0], weak?.[1][0], issues), score };
}

const PASSIVE_BY_ME = /^(?:the\s+)?(.+?)\s+(?:was|were)\s+(\w+)\s+by\s+(?:me|us|myself)\b[,\s]*(.*)$/i;

function suggest(t: string, weakRe: RegExp | undefined, verb: string | undefined, issues: Issue[]): string {
  if (!issues.length) return t;
  let s = t.replace(/^(I|We)\s+/, '').replace(/\b(my|our)\b/gi, 'the');
  const passive = s.match(PASSIVE_BY_ME);
  if (passive) s = `${passive[2]} the ${passive[1]} ${passive[3]}`;
  else if (weakRe && verb) s = `${verb} ${s.replace(weakRe, '').trim()}`;
  s = s.replace(new RegExp(`${FILLER.source}\\s*`, 'gi'), '').replace(/\s{2,}/g, ' ').trim();
  if (issues.some((i) => i.kind === 'too-long')) s = s.split(/(?<=[,;])\s|\s(?:and|which|while)\s/)[0].replace(/[,;]$/, '');
  if (issues.some((i) => i.kind === 'no-metric')) s = `${s.replace(/\.$/, '')}, [impact: e.g. X% faster, N users]`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function reviewBullets(texts: string[]): BulletReview[] {
  return texts.map(reviewBullet);
}
