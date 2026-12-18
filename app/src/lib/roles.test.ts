import { describe, expect, it } from 'vitest';
import { SAMPLE_RESUME } from '../data/samples';
import { meanVector, rankRoles, resourcesFor, roleSimilarities, ROLES } from './roles';
import { extractSkills, SKILLS } from './skills';

describe('roles', () => {
  it('has about 25 roles whose skills all exist in the taxonomy', () => {
    expect(ROLES.length).toBeGreaterThanOrEqual(25);
    const known = new Set(SKILLS.map((s) => s.name));
    for (const r of ROLES) for (const s of [...r.core, ...r.nice]) expect(known.has(s), `${r.id}: ${s}`).toBe(true);
  });

  it('ranks Full-Stack first for the sample resume and lists its gaps', () => {
    const ranked = rankRoles(extractSkills(SAMPLE_RESUME).map((s) => s.name), null);
    expect(ranked[0].role.id).toBe('fullstack');
    expect(ranked[0].missingCore).toEqual([]);
    expect(ranked.at(-1)!.score).toBeLessThan(ranked[0].score);
  });

  it('blends in semantic similarity when available', () => {
    const sims = ROLES.map((r) => (r.id === 'android' ? 0.75 : 0.25));
    const ranked = rankRoles([], sims);
    expect(ranked[0].role.id).toBe('android');
    expect(ranked[0].score).toBe(50);
  });

  it('computes similarities against a normalised mean vector', () => {
    const v = meanVector([[1, 0], [0, 1]]);
    expect(v[0]).toBeCloseTo(Math.SQRT1_2);
    expect(roleSimilarities(v, [[1, 0]])[0]).toBeCloseTo(Math.SQRT1_2);
  });

  it('returns curated learning links with a fallback', () => {
    expect(resourcesFor('Docker')[0].url).toMatch(/^https:\/\/docs\.docker\.com/);
    expect(resourcesFor('Zig')[0].url).toContain('freecodecamp.org');
  });
});
