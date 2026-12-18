import resources from '../data/resources.json';
import rolesData from '../data/roles.json';
import { dot, SEMANTIC_RANGE, scale } from './match';

export interface Role { id: string; title: string; summary: string; core: string[]; nice: string[]; roadmap: string }
export interface RoleScore { role: Role; score: number; coverage: number; semantic: number | null; have: string[]; missingCore: string[]; missingNice: string[] }
export interface Resource { title: string; url: string }

export const ROLES = rolesData as Role[];
const RESOURCES = resources as Record<string, string[][]>;

export const roleText = (r: Role) => `${r.title}. ${r.summary} Skills: ${r.core.join(', ')}.`;

// Score = half skill coverage (core skills count double), half semantic similarity of resume and role description.
// roleSims is the raw cosine for each role (same order as ROLES), or null before the model has loaded.
export function rankRoles(resumeSkills: string[], roleSims: number[] | null): RoleScore[] {
  const have = new Set(resumeSkills);
  return ROLES.map((role, i) => {
    const coreHit = role.core.filter((s) => have.has(s));
    const niceHit = role.nice.filter((s) => have.has(s));
    const coverage = Math.round((100 * (2 * coreHit.length + niceHit.length)) / (2 * role.core.length + role.nice.length));
    const semantic = roleSims ? scale(roleSims[i], ...SEMANTIC_RANGE) : null;
    return {
      role,
      coverage,
      semantic,
      score: semantic === null ? coverage : Math.round(0.5 * coverage + 0.5 * semantic),
      have: [...coreHit, ...niceHit],
      missingCore: role.core.filter((s) => !have.has(s)),
      missingNice: role.nice.filter((s) => !have.has(s)),
    };
  }).sort((a, b) => b.score - a.score || b.coverage - a.coverage);
}

export function roleSimilarities(resumeVec: number[], roleVecs: number[][]): number[] {
  return roleVecs.map((v) => dot(resumeVec, v));
}

// Mean of chunk vectors, re-normalised, as one vector for the whole resume.
export function meanVector(vecs: number[][]): number[] {
  const out = new Array(vecs[0]?.length ?? 0).fill(0);
  for (const v of vecs) v.forEach((x, i) => (out[i] += x));
  const norm = Math.sqrt(out.reduce((s, x) => s + x * x, 0)) || 1;
  return out.map((x) => x / norm);
}

export function resourcesFor(skill: string): Resource[] {
  const curated = RESOURCES[skill]?.map(([title, url]) => ({ title, url }));
  if (curated?.length) return curated;
  return [{ title: `freeCodeCamp articles on ${skill}`, url: `https://www.freecodecamp.org/news/search/?query=${encodeURIComponent(skill)}` }];
}
