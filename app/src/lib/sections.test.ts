import { describe, expect, it } from 'vitest';
import { SAMPLE_RESUME } from '../data/samples';
import { chunk, extractBullets, parseResume } from './sections';

describe('parseResume', () => {
  it('splits the sample resume into sections and reads contact details', () => {
    const r = parseResume(SAMPLE_RESUME);
    expect(Object.keys(r.sections)).toEqual(expect.arrayContaining(['summary', 'experience', 'projects', 'skills', 'education', 'certifications']));
    expect(r.contact).toEqual({
      email: 'aarav.mehta@example.com',
      phone: '+91 98765 43210',
      linkedin: 'linkedin.com/in/aarav-mehta-demo',
      github: 'github.com/aarav-demo',
    });
    expect(r.sections.education).toContain('B.Tech');
    expect(r.bullets).toHaveLength(11);
  });

  it('recognises heading variants and inline "Skills:" lines', () => {
    const r = parseResume('Jane Doe\nWork Experience:\nEngineer at X\nTechnical Skills: Python, SQL\nAcademic Background\nMSc Physics');
    expect(r.sections.experience).toBe('Engineer at X');
    expect(r.sections.skills).toBe('Python, SQL');
    expect(r.sections.education).toBe('MSc Physics');
    expect(r.sections.header).toBe('Jane Doe');
  });

  it('does not mistake long sentences for headings', () => {
    const r = parseResume('Experience building tools for data teams at scale\nmore text');
    expect(r.sections.experience).toBeUndefined();
  });
});

describe('extractBullets', () => {
  it('joins wrapped PDF lines back onto their bullet', () => {
    const b = extractBullets({ experience: '• Built a dashboard for 120 managers\nreplacing three spreadsheets\n• Cut latency by 70%' });
    expect(b.map((x) => x.text)).toEqual(['Built a dashboard for 120 managers replacing three spreadsheets', 'Cut latency by 70%']);
  });

  it('falls back to sentence-like lines when there are no bullet markers', () => {
    const b = extractBullets({ projects: 'ShelfSense\nTrained a recommender on ten thousand book titles using TF-IDF features' });
    expect(b).toEqual([{ section: 'projects', text: 'Trained a recommender on ten thousand book titles using TF-IDF features' }]);
  });
});

describe('chunk', () => {
  it('groups lines into chunks under the word limit', () => {
    const text = Array.from({ length: 10 }, (_, i) => `Line number ${i} has exactly seven words here`).join('\n');
    const chunks = chunk(text, 20);
    expect(chunks.length).toBe(5);
    expect(chunks.every((c) => c.split(' ').length <= 20)).toBe(true);
  });
});
