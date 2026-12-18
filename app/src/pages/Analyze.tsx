import { useId, useMemo } from 'react';
import { Link } from 'react-router';
import { PrivacyNote } from '../components/Layout';
import ResumeInput from '../components/ResumeInput';
import { Bar, Chips, ModelStatusLine, ScoreRing, scoreColor } from '../components/ui';
import { SAMPLE_JD } from '../data/samples';
import type { DensityStatus } from '../lib/density';
import type { ParsedJD } from '../lib/jd';
import { computeMatch, semanticSimilarity } from '../lib/match';
import { SECTION_LABELS, type ParsedResume } from '../lib/sections';
import { reviewBullet } from '../lib/bullets';
import { embeddings } from '../ml/client';
import { useAsyncValue } from '../ml/useModel';
import { useAppState } from '../state';

function JobInput() {
  const { jdText, setJdText, jd } = useAppState();
  const id = useId();
  const must = jd?.skills.filter((s) => s.priority === 'must').length ?? 0;
  const nice = (jd?.skills.length ?? 0) - must;
  return (
    <section className="card flex flex-col gap-3" aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-h`} className="text-lg font-semibold">
          2. Job description
        </h2>
        <button type="button" className="btn btn-ghost min-h-8 px-3 py-1 text-xs" onClick={() => setJdText(SAMPLE_JD)}>
          Use sample job
        </button>
      </div>
      <label htmlFor={`${id}-text`} className="text-sm font-medium">
        Paste the full job posting
      </label>
      <textarea
        id={`${id}-text`}
        className="field min-h-[22.5rem] text-sm leading-relaxed"
        value={jdText}
        onChange={(e) => setJdText(e.target.value)}
        placeholder="Paste the job description, including requirements and nice-to-haves…"
      />
      {jd && (
        <p className="text-xs muted">
          {jd.skills.length} skills detected: {must} must-have, {nice} nice-to-have
        </p>
      )}
    </section>
  );
}

const DENSITY_BADGE: Record<DensityStatus, [string, string]> = {
  missing: ['Missing', 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300'],
  low: ['Mention more', 'bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-300'],
  ok: ['Good', 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300'],
  overused: ['Overused', 'bg-violet-50 text-violet-800 dark:bg-violet-500/10 dark:text-violet-300'],
};

function verdict(score: number) {
  if (score >= 70) return 'Strong match: worth applying, tailor the summary to the role.';
  if (score >= 45) return 'Partial match: close the must-have gaps below before applying.';
  return 'Weak match: this role asks for a different skill set.';
}

function Results({ resume, jd }: { resume: ParsedResume; jd: ParsedJD }) {
  const sem = useAsyncValue(() => semanticSimilarity(resume.text, jd.relevantText || jd.text, (t) => embeddings.embed(t)), [resume, jd]);
  const m = useMemo(() => computeMatch(resume, jd, sem.value), [resume, jd, sem.value]);
  const mustMissing = m.missing.filter((s) => s.priority === 'must').map((s) => s.name);
  const niceMissing = m.missing.filter((s) => s.priority === 'nice').map((s) => s.name);
  const quantified = resume.bullets.filter((b) => !reviewBullet(b.text).issues.some((i) => i.kind === 'no-metric')).length;

  const components = [
    { label: 'Skill overlap', value: m.components.skills, note: 'JD skills found in your resume (must-haves count double)' },
    { label: 'Semantic similarity', value: m.components.semantic, note: 'MiniLM embeddings: does your experience cover each part of the job?' },
    { label: 'Keyword match (TF-IDF)', value: m.components.keywords, note: 'Cosine similarity of weighted terms, like an ATS keyword scan' },
  ];

  const checks: Array<[string, boolean, string]> = [
    ['Email address', !!resume.contact.email, resume.contact.email ?? 'Add a professional email'],
    ['Phone number', !!resume.contact.phone, resume.contact.phone ?? 'Add a phone number'],
    ['LinkedIn', !!resume.contact.linkedin, resume.contact.linkedin ?? 'Add your LinkedIn URL'],
    ['GitHub / portfolio', !!resume.contact.github, resume.contact.github ?? 'Link your GitHub for tech roles'],
    ['Length', resume.words >= 250 && resume.words <= 900, `${resume.words} words (aim for 250-900 for one or two pages)`],
    ...(['experience', 'education', 'skills'] as const).map(
      (k) => [`${SECTION_LABELS[k]} section`, !!resume.sections[k], resume.sections[k] ? 'Found' : 'Not found: use a clear heading'] as [string, boolean, string],
    ),
    ['Quantified bullets', resume.bullets.length > 0 && quantified / resume.bullets.length >= 0.5, `${quantified} of ${resume.bullets.length} bullets include a number`],
  ];

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3" aria-live="polite">
      <section className="card flex flex-col items-center gap-4 text-center lg:row-span-2" aria-labelledby="score-h">
        <h2 id="score-h" className="text-lg font-semibold">
          ATS match score
        </h2>
        <ScoreRing score={m.overall} label="Overall match" />
        <p className={`text-sm font-medium ${scoreColor(m.overall)}`}>{verdict(m.overall)}</p>
        <ul className="w-full space-y-4 text-left">
          {components.map((c) => (
            <li key={c.label}>
              <div className="flex justify-between text-sm font-medium">
                <span>{c.label}</span>
                <span data-testid={`component-${c.label.split(' ')[0].toLowerCase()}`}>{c.value === null ? '…' : c.value}</span>
              </div>
              <Bar value={c.value ?? 0} label={c.label} />
              <p className="mt-1 text-xs muted">{c.note}</p>
            </li>
          ))}
        </ul>
        <ModelStatusLine />
        {sem.error && <p className="text-xs muted">Semantic score unavailable; overall uses skills and keywords.</p>}
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:flex-col">
          <Link to="/roles" className="btn btn-ghost flex-1">
            Roles that fit you
          </Link>
          <Link to="/bullets" className="btn btn-ghost flex-1">
            Improve your bullets
          </Link>
        </div>
      </section>

      <section className="card lg:col-span-2" aria-labelledby="skills-h">
        <h2 id="skills-h" className="text-lg font-semibold">
          Skills
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">Matched ({m.matched.length})</h3>
            <Chips items={m.matched.map((s) => s.name)} tone="match" empty="No JD skills found in your resume yet." />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">Missing must-haves ({mustMissing.length})</h3>
            <Chips items={mustMissing} tone="must" empty="None: every required skill is covered." />
            <h3 className="mb-2 mt-4 text-sm font-semibold">Missing nice-to-haves ({niceMissing.length})</h3>
            <Chips items={niceMissing} tone="nice" empty="None." />
          </div>
        </div>
        {m.extra.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-semibold">Your other skills (not in this JD)</h3>
            <Chips items={m.extra} tone="neutral" empty="" />
          </>
        )}
      </section>

      <section className="card lg:col-span-2" aria-labelledby="sections-h">
        <h2 id="sections-h" className="text-lg font-semibold">
          Section breakdown
        </h2>
        <p className="mt-1 text-xs muted">How much each resume section speaks to this job: JD skills it mentions plus keyword overlap.</p>
        <ul className="mt-4 space-y-3">
          {m.sections.map((s) => (
            <li key={s.section} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="font-medium">{SECTION_LABELS[s.section]}</span>
              <Bar value={s.score} label={`${SECTION_LABELS[s.section]} relevance`} />
              <span className="text-right tabular-nums">{s.score}</span>
            </li>
          ))}
          {!m.sections.length && <li className="text-sm muted">No sections detected. Use headings like Experience, Projects, Skills, Education.</li>}
        </ul>
      </section>

      <section className="card lg:col-span-2" aria-labelledby="density-h">
        <h2 id="density-h" className="text-lg font-semibold">
          Keyword density
        </h2>
        <p className="mt-1 text-xs muted">The job's most important terms and how often your resume uses them. Over 2.5% of all words reads as keyword stuffing.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[26rem] text-left text-sm">
            <thead className="text-xs uppercase muted">
              <tr>
                <th scope="col" className="py-2 pr-3 font-semibold">Keyword</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">In JD</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">In resume</th>
                <th scope="col" className="py-2 pr-3 text-right font-semibold">Density</th>
                <th scope="col" className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {m.density.map((d) => (
                <tr key={d.keyword}>
                  <td className="py-2 pr-3 font-medium">{d.keyword}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{d.jdCount}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{d.resumeCount}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{d.density}%</td>
                  <td className="py-2">
                    <span className={`chip ${DENSITY_BADGE[d.status][1]}`}>{DENSITY_BADGE[d.status][0]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card lg:col-span-3" aria-labelledby="ats-h">
        <h2 id="ats-h" className="text-lg font-semibold">
          ATS readiness checks
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {checks.map(([label, ok, detail]) => (
            <li key={label} className="flex items-start gap-2 text-sm">
              <span aria-hidden="true" className={ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                {ok ? '✓' : '!'}
              </span>
              <span>
                <span className="font-medium">{label}</span>
                <span className="sr-only">{ok ? ' passed' : ' needs attention'}</span>
                <span className="block break-all text-xs muted">{detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function Analyze() {
  const { resume, jd, analyzed, analyze } = useAppState();
  const stale = analyzed && (analyzed.resume !== resume || analyzed.jd !== jd);
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">How well does your resume match the job?</h1>
        <p className="mt-2 max-w-3xl muted">
          Upload a resume and paste a job description to get an ATS-style score from skill overlap, semantic similarity and keyword matching,
          with the skills you are missing.
        </p>
        <PrivacyNote className="mt-3" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ResumeInput />
        <JobInput />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary px-6" disabled={!resume || !jd} onClick={() => analyze()} onMouseEnter={() => embeddings.load()} onFocus={() => embeddings.load()}>
          {analyzed && !stale ? 'Re-analyze' : 'Analyze match'}
        </button>
        {(!resume || !jd) && <p className="text-sm muted">Add both a resume and a job description to continue.</p>}
        {stale && <p className="text-sm text-amber-700 dark:text-amber-400">Inputs changed since the last analysis.</p>}
      </div>
      {analyzed && <Results resume={analyzed.resume} jd={analyzed.jd} />}
    </>
  );
}
