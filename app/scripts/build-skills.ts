// Compiles scripts/skills.txt into src/data/skills.json and fails on duplicate names or aliases.
import { readFileSync, writeFileSync } from 'node:fs';
import { normalizeTerm } from '../src/lib/text';

interface Term { text: string; caseSensitive: boolean }
interface Skill { name: string; category: string; aliases: Term[] }

const skills: Skill[] = [];
let category = '';
for (const raw of readFileSync('scripts/skills.txt', 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || (line.startsWith('#') && !line.startsWith('##'))) continue;
  if (line.startsWith('## ')) { category = line.slice(3).trim(); continue; }
  const [head, rest = ''] = line.split('|').map((s) => s.trim());
  const term = (t: string): Term => ({ text: t.replace(/^!/, '').trim(), caseSensitive: t.startsWith('!') });
  const name = term(head);
  skills.push({ name: name.text, category, aliases: [name, ...rest.split(';').map((s) => s.trim()).filter(Boolean).map(term)] });
}

const seen = new Map<string, string>();
const problems: string[] = [];
for (const s of skills) {
  for (const a of s.aliases) {
    const key = a.caseSensitive ? `cs:${a.text}` : normalizeTerm(a.text);
    if (seen.has(key) && seen.get(key) !== s.name) problems.push(`"${a.text}" in ${s.name} and ${seen.get(key)}`);
    seen.set(key, s.name);
  }
}
if (problems.length) throw new Error(`Duplicate terms:\n${problems.join('\n')}`);

const out = skills.map((s) => ({
  name: s.name,
  category: s.category,
  aliases: s.aliases.map((a) => (a.caseSensitive ? `!${a.text}` : a.text)),
}));
writeFileSync('src/data/skills.json', JSON.stringify(out, null, 1) + '\n');
const categories = new Set(out.map((s) => s.category)).size;
console.log(`${out.length} skills, ${out.reduce((n, s) => n + s.aliases.length, 0)} terms, ${categories} categories`);
