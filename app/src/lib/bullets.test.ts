import { describe, expect, it } from 'vitest';
import { reviewBullet } from './bullets';

const kinds = (t: string) => reviewBullet(t).issues.map((i) => i.kind).sort();

describe('reviewBullet', () => {
  it('passes a strong, quantified bullet', () => {
    const r = reviewBullet('Reduced API p95 latency from 900 ms to 220 ms by adding Redis caching');
    expect(r.issues).toEqual([]);
    expect(r.score).toBe(100);
    expect(r.suggestion).toBe(r.text);
  });

  it('flags weak openings and missing numbers', () => {
    expect(kinds('Responsible for the CI pipeline in GitHub Actions')).toEqual(['no-metric', 'weak-verb']);
    const r = reviewBullet('Worked on the checkout service for the web store');
    expect(r.suggestion).toMatch(/^Built the checkout service/);
    expect(r.suggestion).toContain('[impact:');
  });

  it('flags passive voice and rewrites "was X by me"', () => {
    const r = reviewBullet('The landing page was redesigned by me, improving Lighthouse from 61 to 96');
    expect(r.issues.map((i) => i.kind)).toEqual(['passive', 'first-person']);
    expect(r.suggestion).toBe('Redesigned the landing page improving Lighthouse from 61 to 96');
  });

  it('flags length, filler and pronouns', () => {
    expect(kinds('Fixed bugs')).toContain('too-short');
    const long = 'Implemented ' + Array.from({ length: 35 }, (_, i) => `word${i}`).join(' ') + ' for 3 teams';
    expect(kinds(long)).toContain('too-long');
    expect(kinds('I successfully built various dashboards for 5 teams')).toEqual(['filler', 'first-person']);
  });

  it('counts written-out numbers as metrics', () => {
    expect(kinds('Mentored three interns on testing and code review')).toEqual([]);
  });
});
