// Scores the synthetic resume/JD pairs in eval/data.ts with the same code the app uses (embeddings run in Node)
// and reports how well the score separates good matches from poor ones.
import { env, pipeline } from '@huggingface/transformers';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseJobDescription } from '../src/lib/jd';
import { computeMatch, semanticSimilarity } from '../src/lib/match';
import { parseResume } from '../src/lib/sections';
import { JOBS, POOR_PAIRS, RESUMES } from './data';

env.localModelPath = fileURLToPath(new URL('../public/models/', import.meta.url));
env.allowRemoteModels = false;

const fe = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
const embed = async (texts: string[]) => (await fe(texts, { pooling: 'mean', normalize: true })).tolist() as number[][];

const resumes = new Map(RESUMES.map((r) => [r.id, parseResume(r.text)]));
const jobs = new Map(JOBS.map((j) => [j.id, parseJobDescription(j.text)]));

async function score(rid: string, jid: string) {
  const r = resumes.get(rid)!;
  const j = jobs.get(jid)!;
  const sem = await semanticSimilarity(r.text, j.relevantText || j.text, embed);
  const m = computeMatch(r, j, sem);
  return { resume: rid, job: jid, overall: m.overall, skills: m.components.skills ?? 0, semantic: m.components.semantic ?? 0, keywords: m.components.keywords, semanticRaw: sem, tfidfRaw: m.raw.tfidf };
}

type Row = Awaited<ReturnType<typeof score>> & { label: 'good' | 'poor' };

const rows: Row[] = [];
for (const r of RESUMES) rows.push({ ...(await score(r.id, `j-${r.id.slice(2)}`)), label: 'good' });
for (const [rid, jid] of POOR_PAIRS) rows.push({ ...(await score(rid, jid)), label: 'poor' });

// Mann-Whitney AUC: probability that a random good pair outscores a random poor pair.
function auc(key: keyof Row): number {
  const good = rows.filter((r) => r.label === 'good').map((r) => r[key] as number);
  const poor = rows.filter((r) => r.label === 'poor').map((r) => r[key] as number);
  let wins = 0;
  for (const g of good) for (const p of poor) wins += g > p ? 1 : g === p ? 0.5 : 0;
  return Math.round((1000 * wins) / (good.length * poor.length)) / 1000;
}

const stats = (xs: number[]) => {
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (xs.length - 1));
  return { mean: Math.round(mean * 10) / 10, sd: Math.round(sd * 10) / 10, min: Math.min(...xs), max: Math.max(...xs) };
};

let best = { threshold: 0, accuracy: 0 };
for (let t = 0; t <= 100; t++) {
  const acc = rows.filter((r) => (r.overall >= t) === (r.label === 'good')).length / rows.length;
  if (acc > best.accuracy) best = { threshold: t, accuracy: acc };
}

// Retrieval: for each resume, does its intended job score highest among all 10 jobs?
const matrix: Array<{ resume: string; ranked: Array<[string, number]> }> = [];
let top1 = 0;
for (const r of RESUMES) {
  const scores: Array<[string, number]> = [];
  for (const j of JOBS) scores.push([j.id, (await score(r.id, j.id)).overall]);
  scores.sort((a, b) => b[1] - a[1]);
  if (scores[0][0] === `j-${r.id.slice(2)}`) top1++;
  matrix.push({ resume: r.id, ranked: scores });
}

// Hardest negative: the best-scoring wrong job for each resume (often an adjacent role).
const margins = matrix.map(({ resume, ranked }) => {
  const right = ranked.find(([j]) => j === `j-${resume.slice(2)}`)!;
  const wrong = ranked.find(([j]) => j !== right[0])!;
  return { resume, right: right[1], hardestNegative: wrong[0], hardestScore: wrong[1], margin: right[1] - wrong[1] };
});

const good = stats(rows.filter((r) => r.label === 'good').map((r) => r.overall));
const poor = stats(rows.filter((r) => r.label === 'poor').map((r) => r.overall));
const summary = {
  pairs: rows.length,
  good,
  poor,
  auc: auc('overall'),
  componentAuc: { skills: auc('skills'), semantic: auc('semanticRaw'), keywords: auc('tfidfRaw') },
  threshold: best.threshold,
  accuracy: Math.round(best.accuracy * 1000) / 1000,
  top1,
  resumes: RESUMES.length,
  hardestNegative: stats(margins.map((m) => m.hardestScore)),
  minMargin: Math.min(...margins.map((m) => m.margin)),
};

writeFileSync(new URL('./results.json', import.meta.url), `${JSON.stringify({ note: 'Synthetic data: see eval/data.ts', summary, pairs: rows, margins, matrix }, null, 1)}\n`);
writeFileSync(new URL('../src/data/eval.json', import.meta.url), `${JSON.stringify(summary, null, 1)}\n`);

const md = [
  '| Resume | Job | Label | Overall | Skills | Semantic | Keywords |',
  '|---|---|---|---:|---:|---:|---:|',
  ...rows.map((r) => `| ${r.resume} | ${r.job} | ${r.label} | ${r.overall} | ${r.skills} | ${r.semantic} | ${r.keywords} |`),
].join('\n');
writeFileSync(
  new URL('./results.md', import.meta.url),
  `# Evaluation results (synthetic data)\n\n` +
    `Good pairs: ${good.mean} ± ${good.sd} (min ${good.min}, max ${good.max}). Poor pairs: ${poor.mean} ± ${poor.sd} (min ${poor.min}, max ${poor.max}).\n\n` +
    `ROC-AUC ${summary.auc}; per component: skills ${summary.componentAuc.skills}, semantic ${summary.componentAuc.semantic}, keywords ${summary.componentAuc.keywords}.\n` +
    `Best threshold ${best.threshold}: accuracy ${summary.accuracy}. Intended job ranked first for ${top1}/${RESUMES.length} resumes (10 x 10 matrix).\n\n${md}\n\n` +
    `## Hardest negatives (10 x 10 matrix)\n\n| Resume | Right job | Best wrong job | Score | Margin |\n|---|---:|---|---:|---:|\n` +
    margins.map((m) => `| ${m.resume} | ${m.right} | ${m.hardestNegative} | ${m.hardestScore} | ${m.margin} |`).join('\n') +
    '\n',
);
console.log(JSON.stringify(summary, null, 1));
