import roles from '../data/roles.json';
import { keywordDensity, type DensityRow } from './density';
import { type ParsedJD, type Priority } from './jd';
import { chunk, type ParsedResume, type SectionKey } from './sections';
import { extractSkills } from './skills';
import { cosine, idf, tfidfVector } from './tfidf';

export type Embed = (texts: string[]) => Promise<number[][]>;

// Role descriptions act as a background corpus so that words common to every tech posting get a low IDF.
const BACKGROUND = (roles as Array<{ summary: string; core: string[]; nice: string[] }>).map(
  (r) => `${r.summary} ${r.core.join(' ')} ${r.nice.join(' ')}`,
);

export const WEIGHTS = { skills: 0.4, semantic: 0.35, keywords: 0.25 };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const scale = (x: number, lo: number, hi: number) => Math.round(100 * clamp01((x - lo) / (hi - lo)));

export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

// For each JD chunk take its best-matching resume chunk, then average: "is every part of the job covered somewhere?"
export function chunkCoverage(resumeVecs: number[][], jdVecs: number[][]): number {
  if (!resumeVecs.length || !jdVecs.length) return 0;
  return jdVecs.reduce((s, j) => s + Math.max(...resumeVecs.map((r) => dot(r, j))), 0) / jdVecs.length;
}

// Raw MiniLM cosine for related texts sits around 0.25-0.75; map that range onto 0-100.
export const SEMANTIC_RANGE: [number, number] = [0.25, 0.75];
export const TFIDF_RANGE: [number, number] = [0, 0.35];

export async function semanticSimilarity(resumeText: string, jdText: string, embed: Embed): Promise<number> {
  const r = chunk(resumeText);
  const j = chunk(jdText);
  if (!r.length || !j.length) return 0;
  const vecs = await embed([...r, ...j]);
  return chunkCoverage(vecs.slice(0, r.length), vecs.slice(r.length));
}

export interface SkillMatch { name: string; category: string; priority: Priority }

export interface SectionScore { section: SectionKey; score: number; skillsFound: number; keyword: number }

export interface MatchResult {
  overall: number;
  components: { skills: number | null; semantic: number | null; keywords: number };
  raw: { semantic: number | null; tfidf: number };
  matched: SkillMatch[];
  missing: SkillMatch[];
  extra: string[];
  sections: SectionScore[];
  density: DensityRow[];
}

const SECTION_ORDER: SectionKey[] = ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'];

// semanticRaw is the chunk-coverage cosine from MiniLM, or null while the model is not loaded:
// the score is then built from the other components and reweighted.
export function computeMatch(resume: ParsedResume, jd: ParsedJD, semanticRaw: number | null): MatchResult {
  const jdText = jd.relevantText || jd.text;
  const idfOf = idf([...BACKGROUND, resume.text, jdText]);
  const jdVec = tfidfVector(jdText, idfOf);
  const tfidfRaw = cosine(tfidfVector(resume.text, idfOf), jdVec);

  const resumeSkills = new Set(extractSkills(resume.text).map((s) => s.name));
  const matched: SkillMatch[] = [];
  const missing: SkillMatch[] = [];
  for (const s of jd.skills) {
    const m = { name: s.name, category: s.category, priority: s.priority };
    (resumeSkills.has(s.name) ? matched : missing).push(m);
  }
  const weight = (list: SkillMatch[]) => list.reduce((n, s) => n + (s.priority === 'must' ? 2 : 1), 0);
  const total = weight(matched) + weight(missing);
  const skills = total ? Math.round((100 * weight(matched)) / total) : null;
  const jdSkillNames = new Set(jd.skills.map((s) => s.name));

  const semantic = semanticRaw === null ? null : scale(semanticRaw, ...SEMANTIC_RANGE);
  const keywords = scale(tfidfRaw, ...TFIDF_RANGE);
  const parts: Array<[number, number]> = [[keywords, WEIGHTS.keywords]];
  if (skills !== null) parts.push([skills, WEIGHTS.skills]);
  if (semantic !== null) parts.push([semantic, WEIGHTS.semantic]);
  const overall = Math.round(parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0));

  const sections: SectionScore[] = SECTION_ORDER.filter((k) => resume.sections[k]).map((section) => {
    const text = resume.sections[section]!;
    const found = extractSkills(text).filter((s) => jdSkillNames.has(s.name)).length;
    const keyword = scale(cosine(tfidfVector(text, idfOf), jdVec), ...TFIDF_RANGE);
    const skillPart = jd.skills.length ? Math.min(100, Math.round((100 * found) / Math.max(1, Math.min(jd.skills.length, 8)))) : keyword;
    return { section, skillsFound: found, keyword, score: Math.round(0.6 * skillPart + 0.4 * keyword) };
  });

  return {
    overall,
    components: { skills, semantic, keywords },
    raw: { semantic: semanticRaw, tfidf: tfidfRaw },
    matched,
    missing,
    extra: [...resumeSkills].filter((s) => !jdSkillNames.has(s)).slice(0, 20),
    sections,
    density: keywordDensity(resume.text, jdText, jd.skills, idfOf),
  };
}
