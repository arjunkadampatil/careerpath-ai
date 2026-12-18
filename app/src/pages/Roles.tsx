import { useMemo, useState } from 'react';
import { Bar, Chips, ModelStatusLine, NeedResume, PageHeader, scoreColor } from '../components/ui';
import { chunk } from '../lib/sections';
import { meanVector, rankRoles, resourcesFor, roleSimilarities, roleText, ROLES } from '../lib/roles';
import { extractSkills } from '../lib/skills';
import { embeddings } from '../ml/client';
import { useAsyncValue } from '../ml/useModel';
import { useAppState } from '../state';

async function similarities(text: string): Promise<number[]> {
  const chunks = chunk(text);
  const vecs = await embeddings.embed([...chunks, ...ROLES.map(roleText)]);
  return roleSimilarities(meanVector(vecs.slice(0, chunks.length)), vecs.slice(chunks.length));
}

export default function Roles() {
  const { resume } = useAppState();
  const skills = useMemo(() => (resume ? extractSkills(resume.text).map((s) => s.name) : []), [resume]);
  const sims = useAsyncValue(resume ? () => similarities(resume.text) : null, [resume]);
  const ranked = useMemo(() => rankRoles(skills, sims.value), [skills, sims.value]);
  const [showAll, setShowAll] = useState(false);

  if (!resume) {
    return (
      <>
        <PageHeader title="Roles that fit your resume">Ranks {ROLES.length} common tech roles by how close your resume is to each one.</PageHeader>
        <NeedResume what="your best-fit roles" />
      </>
    );
  }

  const top = ranked[0];
  const list = showAll ? ranked : ranked.slice(0, 10);

  return (
    <>
      <PageHeader title="Roles that fit your resume">
        {ROLES.length} common tech roles ranked by skill coverage (core skills count double) and semantic similarity between your resume and
        each role description. {skills.length} skills found in your resume.
      </PageHeader>
      <ModelStatusLine />

      <section className="card mt-4 border-primary/40 dark:border-indigo-400/40" aria-labelledby="top-h">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary dark:text-indigo-300">Best fit</p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="top-h" className="text-xl font-bold" data-testid="top-role">
            {top.role.title}
          </h2>
          <span className={`font-display text-2xl font-bold ${scoreColor(top.score)}`}>{top.score}%</span>
        </div>
        <p className="mt-2 text-sm muted">{top.role.summary}</p>

        <h3 className="mt-5 text-base font-semibold">Your skill-gap roadmap</h3>
        {top.missingCore.length === 0 ? (
          <p className="mt-2 text-sm">You already list every core skill for this role. Next: deepen them with projects and add the nice-to-haves below.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {top.missingCore.map((skill, i) => (
              <li key={skill} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary dark:bg-indigo-500/15 dark:text-indigo-300">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{skill}</p>
                  <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {resourcesFor(skill).map((r) => (
                      <li key={r.url}>
                        <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline dark:text-indigo-300">
                          {r.title}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        )}
        {top.missingNice.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-sm font-semibold">Then, nice-to-haves</h3>
            <Chips items={top.missingNice} tone="nice" empty="" />
          </>
        )}
        <a href={top.role.roadmap} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-5">
          Full roadmap on roadmap.sh<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </section>

      <section className="card mt-6" aria-labelledby="all-h">
        <h2 id="all-h" className="text-lg font-semibold">
          All roles
        </h2>
        <ol className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
          {list.map((r, i) => (
            <li key={r.role.id} className="py-3">
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <span className="w-6 text-sm tabular-nums muted">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.role.title}</span>
                    <Bar value={r.score} label={`${r.role.title} fit`} />
                  </span>
                  <span className="w-12 text-right font-semibold tabular-nums">{r.score}%</span>
                </summary>
                <div className="mt-3 space-y-2 pl-9 text-sm">
                  <p className="muted">
                    Skill coverage {r.coverage}%{r.semantic !== null && ` · semantic similarity ${r.semantic}%`}
                  </p>
                  <Chips items={r.have} tone="match" empty="None of this role's listed skills yet." />
                  {r.missingCore.length > 0 && (
                    <div>
                      <p className="mb-1 font-medium">Missing core skills</p>
                      <Chips items={r.missingCore} tone="must" empty="" />
                    </div>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ol>
        {!showAll && (
          <button type="button" className="btn btn-ghost mt-3" onClick={() => setShowAll(true)}>
            Show all {ranked.length} roles
          </button>
        )}
      </section>
    </>
  );
}
