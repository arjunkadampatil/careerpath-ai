import { describe, expect, it } from 'vitest';
import { SAMPLE_JD } from '../data/samples';
import { parseJobDescription } from './jd';

const priorities = (text: string) => Object.fromEntries(parseJobDescription(text).skills.map((s) => [s.name, s.priority]));

describe('parseJobDescription', () => {
  it('splits must-have and nice-to-have skills by heading', () => {
    const p = priorities(SAMPLE_JD);
    expect(p).toMatchObject({ React: 'must', TypeScript: 'must', Jest: 'must', 'Next.js': 'nice', Playwright: 'nice', 'Tailwind CSS': 'nice' });
  });

  it('treats inline "is a plus" lines as nice-to-have', () => {
    expect(priorities('Requirements\n- Python and SQL\n- Docker is a plus')).toEqual({ Python: 'must', SQL: 'must', Docker: 'nice' });
  });

  it('keeps a skill as must-have if any line requires it', () => {
    expect(priorities('Preferred:\n- GraphQL\nRequirements:\n- GraphQL APIs')).toEqual({ GraphQL: 'must' });
  });

  it('drops boilerplate sections and role names', () => {
    const jd = parseJobDescription('Frontend Engineer\nAbout us\nWe use Salesforce everywhere\nRequirements\n- React\nBenefits\n- Free Notion licence');
    expect(jd.skills.map((s) => s.name)).toEqual(['React']);
    expect(jd.relevantText).not.toContain('Salesforce');
  });
});
