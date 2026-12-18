import taxonomy from '../data/skills.json';
import { escapeRegExp, normalizeTerm } from './text';

export interface SkillEntry { name: string; category: string; aliases: string[] }
export interface FoundSkill { name: string; category: string; count: number }

export const SKILLS = taxonomy as SkillEntry[];
const BY_NAME = new Map(SKILLS.map((s) => [s.name, s]));

interface Matcher { skill: SkillEntry; re: RegExp; length: number; caseSensitive: boolean }

// Boundaries: a term must not touch letters, digits or + # & on either side ("C" must not match "C++" or "R&D").
const BEFORE = "(?<![A-Za-z0-9+#&@])";
const AFTER = "(?![A-Za-z0-9+#&@]|\\.[A-Za-z0-9])";

function pattern(term: string): string {
  return term
    .split(/[\s-]+/)
    .map(escapeRegExp)
    .join('[\\s\\-]*');
}

const MATCHERS: Matcher[] = SKILLS.flatMap((skill) =>
  skill.aliases.map((alias) => {
    const cs = alias.startsWith('!');
    const term = cs ? alias.slice(1) : alias;
    return { skill, re: new RegExp(BEFORE + pattern(term) + AFTER, cs ? 'g' : 'gi'), length: term.length, caseSensitive: cs };
  }),
).sort((a, b) => b.length - a.length);

const ALIAS_LOOKUP = new Map<string, string>();
for (const s of SKILLS) for (const a of s.aliases) ALIAS_LOOKUP.set(normalizeTerm(a.replace(/^!/, '')), s.name);

// "Go to market", "Spring 2024", "Excel at": a capitalised everyday word that starts a sentence and runs into
// lowercase text or a number is not the skill.
function sentenceStartWord(text: string, start: number, end: number): boolean {
  const before = text.slice(Math.max(0, start - 3), start);
  const atStart = start === 0 || /(^|[.!?:\n]\s*|\n[\s•·▪●◦*\-–—]*)$/.test(before) || /^\s*[•·▪●◦*\-–—]\s*$/.test(before);
  return atStart && /^\s+([a-z]|\d)/.test(text.slice(end, end + 3));
}

// Every skill mentioned in the text, longest match first so "React Native" is not also counted as "React".
export function extractSkills(text: string): FoundSkill[] {
  const taken: Array<[number, number]> = [];
  const counts = new Map<string, number>();
  for (const m of MATCHERS) {
    for (const hit of text.matchAll(m.re)) {
      const start = hit.index ?? 0;
      const end = start + hit[0].length;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      if (m.caseSensitive && sentenceStartWord(text, start, end)) continue;
      taken.push([start, end]);
      counts.set(m.skill.name, (counts.get(m.skill.name) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, category: BY_NAME.get(name)!.category, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

// Canonical name for a single term, e.g. "reactjs" -> "React", "k8s" -> "Kubernetes"
export function canonicalSkill(term: string): string | undefined {
  return ALIAS_LOOKUP.get(normalizeTerm(term));
}

export const skillCategory = (name: string) => BY_NAME.get(name)?.category;
