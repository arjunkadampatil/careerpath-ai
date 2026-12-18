import { describe, expect, it } from 'vitest';
import { canonicalSkill, extractSkills, SKILLS, skillCategory } from './skills';

const names = (text: string) => extractSkills(text).map((s) => s.name).sort();

describe('skill taxonomy', () => {
  it('has the expected size and no duplicate names', () => {
    expect(SKILLS.length).toBeGreaterThanOrEqual(800);
    expect(new Set(SKILLS.map((s) => s.name)).size).toBe(SKILLS.length);
  });

  it('maps aliases to canonical names', () => {
    expect(canonicalSkill('React.js')).toBe('React');
    expect(canonicalSkill('JS')).toBe('JavaScript');
    expect(canonicalSkill('k8s')).toBe('Kubernetes');
    expect(canonicalSkill('sklearn')).toBe('Scikit-learn');
    expect(canonicalSkill('not a skill')).toBeUndefined();
    expect(skillCategory('PostgreSQL')).toBeDefined();
  });
});

describe('extractSkills', () => {
  it('finds skills written with aliases', () => {
    expect(names('Built apps in ReactJS and NodeJS on k8s with Postgres')).toEqual(['Kubernetes', 'Node.js', 'PostgreSQL', 'React']);
  });

  it('prefers the longest match', () => {
    expect(names('Shipped a React Native app')).toEqual(['React Native']);
    expect(names('Spring Boot services and React Native plus React')).toEqual(['React', 'React Native', 'Spring Boot']);
  });

  it('respects symbol boundaries', () => {
    expect(names('C, C++ and C# developer')).toEqual(['C', 'C#', 'C++']);
    expect(names('R&D lab using R for statistics')).toEqual(['R', 'Statistics']);
  });

  it('does not treat everyday words as skills', () => {
    expect(names('Go to market strategy. Excel at teamwork. Less than a week. Spring 2024 semester.')).toEqual(['Teamwork']);
    expect(names('Took a rest after the sprint')).toEqual([]);
  });

  it('counts repeated mentions', () => {
    const py = extractSkills('Python scripts. More python. PYTHON!').find((s) => s.name === 'Python');
    expect(py?.count).toBe(3);
  });
});
