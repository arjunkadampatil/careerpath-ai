import { cleanText, wordCount } from './text';

export const SECTION_KEYS = ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number] | 'header' | 'other';

export const SECTION_LABELS: Record<SectionKey, string> = {
  header: 'Header',
  summary: 'Summary',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  other: 'Other',
};

const HEADINGS: Array<[SectionKey, RegExp]> = [
  ['summary', /^(professional |career )?(summary|profile|objective|about( me)?|overview)$/],
  ['experience', /^((work|professional|relevant|industry) )?(experience|employment( history)?|work history|internships?)$/],
  ['projects', /^((personal|academic|key|selected|technical|major) )?projects?$/],
  ['skills', /^((technical|key|core|relevant) )?(skills|competencies|technologies|tech stack|tools( and technologies)?|skills and tools|technical proficiencies)$/],
  ['education', /^(education|academics?|academic (background|qualifications?|details)|educational qualifications?)$/],
  ['certifications', /^(certifications?|certificates|licenses( and certifications)?|courses|courses and certifications)$/],
  ['achievements', /^(achievements|awards|honou?rs( and awards)?|accomplishments|extra ?curricular( activities)?|positions of responsibility|leadership|activities|publications)$/],
];

const BULLET = /^\s*([•·▪●◦■□➢➤►▸✓✔*\-–—]|\d{1,2}[.)])\s+/;

function headingKey(line: string): SectionKey | null {
  const t = line.trim().replace(/[:：]$/, '').replace(/\s+/g, ' ').toLowerCase().replace(/&/g, 'and');
  if (!t || t.split(' ').length > 5) return null;
  for (const [key, re] of HEADINGS) if (re.test(t)) return key;
  return null;
}

export interface ParsedResume {
  text: string;
  sections: Partial<Record<SectionKey, string>>;
  bullets: Bullet[];
  contact: { email?: string; phone?: string; linkedin?: string; github?: string };
  words: number;
}

export interface Bullet { section: SectionKey; text: string }

// Splits a resume into sections by recognising heading lines ("EXPERIENCE", "Technical Skills:", ...).
// "Skills: Python, SQL" on one line starts the skills section and keeps the text after the colon.
export function parseResume(raw: string): ParsedResume {
  const text = cleanText(raw);
  const sections: Partial<Record<SectionKey, string[]>> = {};
  let current: SectionKey = 'header';
  for (const line of text.split('\n')) {
    const inline = line.match(/^\s*([A-Za-z &]{3,40})\s*[:：]\s*(.+)$/);
    const key = headingKey(line) ?? (inline ? headingKey(inline[1]) : null);
    if (key) {
      current = key;
      if (inline && headingKey(inline[1]) === key) (sections[current] ??= []).push(inline[2]);
      continue;
    }
    (sections[current] ??= []).push(line);
  }
  const joined = Object.fromEntries(
    Object.entries(sections).map(([k, lines]) => [k, lines!.join('\n').trim()]).filter(([, v]) => v),
  ) as Partial<Record<SectionKey, string>>;

  return {
    text,
    sections: joined,
    bullets: extractBullets(joined),
    contact: {
      email: text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0],
      phone: text.match(/(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/)?.[0],
      linkedin: text.match(/linkedin\.com\/[\w\-/]+/i)?.[0],
      github: text.match(/github\.com\/[\w-]+/i)?.[0],
    },
    words: wordCount(text),
  };
}

// Bullet points of the experience and projects sections. Wrapped lines (common in PDF text) are joined back.
// Sections written without bullet markers fall back to their sentence-like lines.
export function extractBullets(sections: Partial<Record<SectionKey, string>>): Bullet[] {
  const out: Bullet[] = [];
  for (const section of ['experience', 'projects'] as const) {
    const body = sections[section];
    if (!body) continue;
    const lines = body.split('\n').filter((l) => l.trim());
    const marked = lines.some((l) => BULLET.test(l));
    const items: string[] = [];
    let open = false;
    for (const line of lines) {
      if (marked && BULLET.test(line)) {
        items.push(line.replace(BULLET, '').trim());
        open = true;
      } else if (open && /^\s*[a-z(]/.test(line)) {
        items[items.length - 1] += ` ${line.trim()}`;
      } else {
        open = false;
        if (!marked && wordCount(line) >= 8) items.push(line.trim());
      }
    }
    for (const text of items) if (wordCount(text) >= 3) out.push({ section, text });
  }
  return out;
}

// Splits text into chunks of whole lines/sentences, at most maxWords each (MiniLM reads up to 256 tokens).
export function chunk(text: string, maxWords = 60): string[] {
  const pieces = text
    .split(/\n+/)
    .flatMap((l) => l.split(/(?<=[.!?;])\s+/))
    .map((s) => s.trim())
    .filter((s) => wordCount(s) >= 2);
  const chunks: string[] = [];
  let cur: string[] = [];
  let n = 0;
  for (const p of pieces) {
    const w = wordCount(p);
    if (n + w > maxWords && cur.length) {
      chunks.push(cur.join(' '));
      cur = [];
      n = 0;
    }
    cur.push(p);
    n += w;
  }
  if (cur.length) chunks.push(cur.join(' '));
  return chunks.map((c) => c.split(/\s+/).slice(0, maxWords * 2).join(' '));
}
