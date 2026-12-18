// Builds src/data/trends.json from the lukebarousse/data_jobs dataset (Apache-2.0).
// The 231 MB CSV is downloaded once into scripts/.cache and is not committed; the small JSON output is.
import { parse } from 'csv-parse';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createWriteStream } from 'node:fs';
import { canonicalSkill } from '../src/lib/skills';

const CSV_URL = 'https://huggingface.co/datasets/lukebarousse/data_jobs/resolve/main/data_jobs.csv';
const CACHE = new URL('./.cache/', import.meta.url);
const CSV = new URL('data_jobs.csv', CACHE);
const OUT = new URL('../src/data/trends.json', import.meta.url);
const TOP = 15;

type Counter = Map<string, number>;
const inc = (m: Counter, k: string, by = 1) => m.set(k, (m.get(k) ?? 0) + by);

interface Bucket { postings: number; withSkills: number; skills: Counter; salaries: number[]; remote: number }
const bucket = (): Bucket => ({ postings: 0, withSkills: 0, skills: new Map(), salaries: [], remote: 0 });

// Dataset names are lowercase ("power bi", "aws"); show them the way the rest of the app does.
const RENAME: Record<string, string> = { aws: 'Amazon Web Services', gcp: 'Google Cloud Platform', azure: 'Microsoft Azure', excel: 'Microsoft Excel', 'sql server': 'Microsoft SQL Server', 'power bi': 'Power BI', powerpoint: 'Microsoft PowerPoint', word: 'Microsoft Word', sheets: 'Google Sheets', spark: 'Apache Spark', kafka: 'Apache Kafka', airflow: 'Apache Airflow', hadoop: 'Hadoop', go: 'Go', 'sas': 'SAS' };
function displayName(raw: string): string {
  const k = raw.trim().toLowerCase();
  return RENAME[k] ?? canonicalSkill(k) ?? k.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function parseSkills(cell: string): string[] {
  if (!cell) return [];
  return [...cell.matchAll(/'([^']+)'/g)].map((m) => displayName(m[1]));
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return Math.round(s[Math.floor(s.length / 2)]);
};

function top(b: Bucket) {
  return [...b.skills]
    .sort((x, y) => y[1] - x[1])
    .slice(0, TOP)
    .map(([skill, n]) => ({ skill, share: Math.round((1000 * n) / Math.max(1, b.withSkills)) / 10 }));
}

async function main() {
  if (!existsSync(CSV)) {
    mkdirSync(CACHE, { recursive: true });
    console.log(`downloading ${CSV_URL}`);
    const res = await fetch(CSV_URL);
    if (!res.ok || !res.body) throw new Error(`download failed: ${res.status}`);
    await pipeline(Readable.fromWeb(res.body as never), createWriteStream(CSV));
  }

  const all = bucket();
  const india = bucket();
  const byRole = new Map<string, { all: Bucket; india: Bucket }>();
  const monthly = new Map<string, { postings: number; skills: Counter }>();
  let rows = 0;
  let minDate = '9999';
  let maxDate = '0000';

  const add = (b: Bucket, skills: string[], salary: number, remote: boolean) => {
    b.postings++;
    if (remote) b.remote++;
    if (skills.length) b.withSkills++;
    for (const s of skills) inc(b.skills, s);
    if (salary > 0) b.salaries.push(salary);
  };

  const parser = createReadStream(CSV).pipe(parse({ columns: true, relax_quotes: true }));
  for await (const r of parser as AsyncIterable<Record<string, string>>) {
    rows++;
    const role = r.job_title_short;
    const skills = [...new Set(parseSkills(r.job_skills))];
    const salary = Number(r.salary_year_avg) || 0;
    const remote = r.job_work_from_home === 'True';
    const isIndia = r.job_country === 'India';
    if (!byRole.has(role)) byRole.set(role, { all: bucket(), india: bucket() });
    add(all, skills, salary, remote);
    add(byRole.get(role)!.all, skills, salary, remote);
    if (isIndia) {
      add(india, skills, salary, remote);
      add(byRole.get(role)!.india, skills, salary, remote);
    }
    const date = r.job_posted_date.slice(0, 10);
    if (date < minDate) minDate = date;
    if (date > maxDate) maxDate = date;
    const month = date.slice(0, 7);
    if (!monthly.has(month)) monthly.set(month, { postings: 0, skills: new Map() });
    const m = monthly.get(month)!;
    if (skills.length) m.postings++;
    for (const s of skills) inc(m.skills, s);
  }

  const trendSkills = top(all).slice(0, 8).map((s) => s.skill);
  const months = [...monthly.keys()].sort();
  const out = {
    source: {
      name: 'data_jobs (2023 data & software job postings)',
      author: 'Luke Barousse',
      url: 'https://huggingface.co/datasets/lukebarousse/data_jobs',
      license: 'Apache-2.0',
      rows,
      from: minDate,
      to: maxDate,
    },
    overall: { postings: all.postings, remoteShare: Math.round((1000 * all.remote) / all.postings) / 10, topSkills: top(all) },
    india: { postings: india.postings, topSkills: top(india) },
    roles: [...byRole]
      .sort((a, b) => b[1].all.postings - a[1].all.postings)
      .map(([role, b]) => ({
        role,
        postings: b.all.postings,
        medianSalaryUsd: median(b.all.salaries),
        salarySamples: b.all.salaries.length,
        remoteShare: Math.round((1000 * b.all.remote) / b.all.postings) / 10,
        topSkills: top(b.all),
        india: { postings: b.india.postings, topSkills: top(b.india) },
      })),
    monthly: {
      skills: trendSkills,
      points: months.map((month) => {
        const m = monthly.get(month)!;
        return {
          month,
          ...Object.fromEntries(trendSkills.map((s) => [s, Math.round((1000 * (m.skills.get(s) ?? 0)) / Math.max(1, m.postings)) / 10])),
        };
      }),
    },
  };
  writeFileSync(OUT, `${JSON.stringify(out, null, 1)}\n`);
  console.log(`${rows} postings, ${byRole.size} roles, ${months.length} months -> src/data/trends.json`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
