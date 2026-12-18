import { type FoundSkill, extractSkills } from './skills';
import { cleanText } from './text';

export type Priority = 'must' | 'nice';

export interface ParsedJD {
  text: string;
  relevantText: string; // without "about us", benefits and legal boilerplate
  skills: Array<FoundSkill & { priority: Priority }>;
}

const NICE_HEADING = /(preferred|nice[\s-]to[\s-]have|good[\s-]to[\s-]have|bonus|desirable|plus|optional|additional)/i;
const MUST_HEADING = /(requirements?|required|qualifications|must[\s-]have|what you('ll| will)? (need|bring)|who you are|skills|responsibilities|what you('ll| will) do|the role|minimum|basic|key)/i;
const SKIP_HEADING = /(about (us|the company|company)|benefits|perks|what we offer|why join|equal opportunity|how to apply|compensation|salary|our (culture|values)|location)/i;
// Role names, not skills a resume can list: "Frontend Engineer" in a title should not demand "Frontend Development".
const ROLE_WORDS = new Set(['Frontend Development', 'Backend Development', 'Full-Stack Development', 'Web Development', 'Mobile Development', 'Software Engineering', 'Game Development']);
const NICE_INLINE = /(preferred|nice[\s-]to[\s-]have|good[\s-]to[\s-]have|is a plus|are a plus|a bonus|bonus points|desirable|optional|familiarity with|exposure to)/i;

function isHeading(line: string): boolean {
  const t = line.trim();
  return t.length > 0 && t.length <= 60 && (/[:：]$/.test(t) || (/^[A-Z][^.!?]*$/.test(t) && t.split(/\s+/).length <= 6));
}

// Reads a job description line by line. Skills under "Preferred / Nice to have" headings, or on lines that say
// "is a plus", count as nice-to-have; everything else that mentions a skill counts as must-have.
export function parseJobDescription(raw: string): ParsedJD {
  const text = cleanText(raw);
  let mode: Priority | 'skip' = 'must';
  const priority = new Map<string, Priority>();
  const counts = new Map<string, FoundSkill>();
  const relevant: string[] = [];

  for (const line of text.split('\n')) {
    if (isHeading(line)) {
      if (NICE_HEADING.test(line)) mode = 'nice';
      else if (SKIP_HEADING.test(line)) mode = 'skip';
      else if (MUST_HEADING.test(line)) mode = 'must';
      if (mode === 'skip') continue;
    }
    if (mode === 'skip') continue;
    relevant.push(line);
    const linePriority: Priority = mode === 'nice' || NICE_INLINE.test(line) ? 'nice' : 'must';
    for (const s of extractSkills(line).filter((x) => !ROLE_WORDS.has(x.name))) {
      const prev = counts.get(s.name);
      counts.set(s.name, { ...s, count: (prev?.count ?? 0) + s.count });
      if (priority.get(s.name) !== 'must') priority.set(s.name, linePriority);
    }
  }

  const skills = [...counts.values()]
    .map((s) => ({ ...s, priority: priority.get(s.name)! }))
    .sort((a, b) => (a.priority === b.priority ? b.count - a.count : a.priority === 'must' ? -1 : 1));
  return { text, relevantText: relevant.join('\n'), skills };
}
