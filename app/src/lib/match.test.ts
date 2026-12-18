import { describe, expect, it } from 'vitest';
import { SAMPLE_JD, SAMPLE_RESUME } from '../data/samples';
import { keywordDensity } from './density';
import { parseJobDescription } from './jd';
import { chunkCoverage, computeMatch, scale, semanticSimilarity, WEIGHTS } from './match';
import { parseResume } from './sections';
import { idf } from './tfidf';

const resume = parseResume(SAMPLE_RESUME);
const jd = parseJobDescription(SAMPLE_JD);
const unrelatedJd = parseJobDescription(
  'Registered Nurse\nRequirements\n- Patient care in an ICU setting\n- BLS and ACLS certification\n- Administer medication and monitor vitals\nNice to have\n- Pediatric experience',
);

describe('computeMatch', () => {
  it('scores a relevant job far above an unrelated one', () => {
    const good = computeMatch(resume, jd, null);
    const poor = computeMatch(resume, unrelatedJd, null);
    expect(good.overall).toBeGreaterThan(45);
    expect(poor.overall).toBeLessThan(15);
  });

  it('lists matched and missing skills with priorities', () => {
    const m = computeMatch(resume, jd, null);
    expect(m.matched.map((s) => s.name)).toEqual(expect.arrayContaining(['React', 'TypeScript', 'Jest', 'Git']));
    expect(m.missing).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'GraphQL', priority: 'must' }), expect.objectContaining({ name: 'Next.js', priority: 'nice' })]));
    expect(m.extra).toContain('Python');
  });

  it('weights must-haves double in the skill component', () => {
    const r = parseResume('Skills: Python');
    const j = parseJobDescription('Requirements\n- Python\n- SQL\nNice to have\n- Docker');
    expect(computeMatch(r, j, null).components.skills).toBe(40); // 2 of (2 + 2 + 1)
  });

  it('adds the semantic component once available and reweights without it', () => {
    const without = computeMatch(resume, jd, null);
    const withSem = computeMatch(resume, jd, 0.75);
    expect(without.components.semantic).toBeNull();
    expect(withSem.components.semantic).toBe(100);
    const { skills, keywords } = withSem.components;
    expect(withSem.overall).toBe(Math.round(skills! * WEIGHTS.skills + 100 * WEIGHTS.semantic + keywords * WEIGHTS.keywords));
  });

  it('falls back to keywords and semantics when the JD lists no known skills', () => {
    const m = computeMatch(resume, parseJobDescription('We want someone kind and curious.'), 0.5);
    expect(m.components.skills).toBeNull();
    expect(m.overall).toBe(Math.round((m.components.keywords * WEIGHTS.keywords + 50 * WEIGHTS.semantic) / (WEIGHTS.keywords + WEIGHTS.semantic)));
  });

  it('scores the sections that speak to the job highest', () => {
    const bySection = Object.fromEntries(computeMatch(resume, jd, null).sections.map((s) => [s.section, s.score]));
    expect(bySection.skills).toBeGreaterThan(bySection.education);
    expect(bySection.experience).toBeGreaterThan(bySection.certifications);
  });
});

describe('semantic helpers', () => {
  it('scales raw cosines into 0-100', () => {
    expect(scale(0.25, 0.25, 0.75)).toBe(0);
    expect(scale(0.5, 0.25, 0.75)).toBe(50);
    expect(scale(0.9, 0.25, 0.75)).toBe(100);
  });

  it('averages each JD chunk best match', () => {
    expect(chunkCoverage([[1, 0], [0, 1]], [[1, 0], [0.6, 0.8]])).toBeCloseTo((1 + 0.8) / 2);
    expect(chunkCoverage([], [[1, 0]])).toBe(0);
  });

  it('embeds resume and JD chunks in one call', async () => {
    const calls: string[][] = [];
    const embed = async (texts: string[]) => {
      calls.push(texts);
      return texts.map((_, i) => (i === 0 ? [1, 0] : [0.8, 0.6]));
    };
    const sim = await semanticSimilarity('Built React apps for clinics', 'Build React apps', embed);
    expect(calls).toHaveLength(1);
    expect(sim).toBeCloseTo(0.8);
  });
});

describe('keywordDensity', () => {
  it('flags missing and overused keywords', () => {
    const resumeText = 'React React React React React developer. Built things with React and TypeScript.';
    const jdText = 'Requirements\n- React\n- GraphQL';
    const rows = keywordDensity(resumeText, jdText, parseJobDescription(jdText).skills, idf([resumeText, jdText]));
    const byKey = Object.fromEntries(rows.map((r) => [r.keyword, r.status]));
    expect(byKey).toMatchObject({ React: 'overused', GraphQL: 'missing' });
  });
});
