import { extractSkills, type FoundSkill } from './skills';
import { contentTerms, escapeRegExp, words } from './text';
import { termFrequencies } from './tfidf';

export type DensityStatus = 'missing' | 'low' | 'ok' | 'overused';
export interface DensityRow { keyword: string; jdCount: number; resumeCount: number; density: number; status: DensityStatus }

const OVERUSED = 2.5; // percent of all resume words: beyond this a term reads as keyword stuffing

// The JD's most important keywords (skills first, then the highest TF-IDF terms) and how often the resume uses each.
export function keywordDensity(
  resumeText: string,
  jdText: string,
  jdSkills: FoundSkill[],
  idfOf: (t: string) => number,
  limit = 15,
): DensityRow[] {
  const total = Math.max(1, words(resumeText).length);
  const rows: DensityRow[] = [];
  const seen = new Set<string>();

  const resumeSkillCounts = new Map(extractSkills(resumeText).map((s) => [s.name, s.count]));
  for (const s of [...jdSkills].sort((a, b) => b.count - a.count).slice(0, 10)) {
    seen.add(contentTerms(s.name).join(' '));
    rows.push(row(s.name, s.count, resumeSkillCounts.get(s.name) ?? 0, total));
  }

  const resumeTf = termFrequencies(resumeText);
  const ranked = [...termFrequencies(jdText)]
    .filter(([t, f]) => f >= 2 && t.length > 2 && !seen.has(t))
    .map(([t, f]) => [t, f, f * idfOf(t)] as const)
    .sort((a, b) => b[2] - a[2]);
  for (const [t, f] of ranked) {
    if (rows.length >= limit) break;
    rows.push(row(displayTerm(t, jdText), f, resumeTf.get(t) ?? 0, total));
  }
  return rows;
}

function row(keyword: string, jdCount: number, resumeCount: number, total: number): DensityRow {
  const density = Math.round((1000 * resumeCount) / total) / 10;
  const status: DensityStatus = resumeCount === 0 ? 'missing' : density > OVERUSED ? 'overused' : resumeCount < Math.min(2, jdCount) ? 'low' : 'ok';
  return { keyword, jdCount, resumeCount, density, status };
}

// Stems like "deploy" read oddly; show the first surface form the JD actually used.
function displayTerm(stemmed: string, jdText: string): string {
  const m = jdText.match(new RegExp(`\\b${escapeRegExp(stemmed)}[a-z]*`, 'i'));
  return m ? m[0].toLowerCase() : stemmed;
}
