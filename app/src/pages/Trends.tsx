import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react';
import type { ChartTheme } from '../components/TrendCharts';
import { PageHeader } from '../components/ui';
import trends from '../data/trends.json';
import { useAppState } from '../state';
import { extractSkills } from '../lib/skills';

// Recharts is the heaviest dependency; the page renders at once and the charts stream in.
const SkillBars = lazy(() => import('../components/TrendCharts').then((m) => ({ default: m.SkillBars })));
const MonthlyLines = lazy(() => import('../components/TrendCharts').then((m) => ({ default: m.MonthlyLines })));
const chartFallback = <div className="h-full animate-pulse rounded-card bg-slate-100 dark:bg-slate-800" />;

const SERIES = { light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'], dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'] };

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

const fmt = new Intl.NumberFormat('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Trends() {
  const dark = useDark();
  const { resume } = useAppState();
  const id = useId();
  const [role, setRole] = useState('all');
  const [region, setRegion] = useState<'global' | 'india'>('global');
  const have = useMemo(() => new Set(resume ? extractSkills(resume.text).map((s) => s.name) : []), [resume]);

  const selected = role === 'all' ? null : trends.roles.find((r) => r.role === role)!;
  const scope = selected ? (region === 'india' ? selected.india : selected) : region === 'india' ? trends.india : trends.overall;
  const bars = scope.topSkills.map((s) => ({ ...s, have: have.has(s.skill) }));

  const ink = dark ? '#cbd5e1' : '#334155';
  const grid = dark ? '#1e293b' : '#e2e8f0';
  const primary = dark ? '#818cf8' : '#4f46e5';
  const lineSkills = trends.monthly.skills.slice(0, 5);
  const points = trends.monthly.points.map((p) => ({ ...p, label: MONTHS[Number(p.month.slice(5)) - 1] }));
  const colors = dark ? SERIES.dark : SERIES.light;
  const theme: ChartTheme = { ink, grid, primary, colors, tooltip: { background: dark ? '#0f172a' : '#fff', border: `1px solid ${grid}`, borderRadius: 12, color: ink, fontSize: 13 } };

  return (
    <>
      <PageHeader title="Trending skills">
        What employers asked for in {fmt.format(trends.source.rows)} data and software job postings from {trends.source.from.slice(0, 4)}. Share = percentage
        of postings (with skills listed) that mention the skill.{resume && ' Skills on your resume are marked.'}
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor={`${id}-role`} className="mb-1 block text-sm font-medium">
            Role
          </label>
          <select id={`${id}-role`} className="field w-auto" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="all">All roles</option>
            {trends.roles.map((r) => (
              <option key={r.role} value={r.role}>
                {r.role}
              </option>
            ))}
          </select>
        </div>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Region</legend>
          <div className="inline-flex rounded-card border border-slate-300 p-0.5 dark:border-slate-700">
            {(['global', 'india'] as const).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={region === r}
                onClick={() => setRegion(r)}
                className={`rounded-[10px] px-4 py-1.5 text-sm font-medium ${region === r ? 'bg-primary text-white' : 'text-slate-700 dark:text-slate-300'}`}
              >
                {r === 'global' ? 'Global' : 'India'}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3" aria-labelledby={`${id}-top`}>
          <h2 id={`${id}-top`} className="text-lg font-semibold">
            Top {bars.length} skills · {selected?.role ?? 'all roles'} · {region === 'india' ? 'India' : 'global'}
          </h2>
          <p className="mt-1 text-xs muted">{fmt.format(scope.postings)} postings</p>
          <div className="mt-4 h-[30rem]" role="img" aria-label={`Bar chart: ${bars.map((b) => `${b.skill} ${b.share}%`).join(', ')}`}>
            <Suspense fallback={chartFallback}>
              <SkillBars data={bars} have={have} theme={theme} />
            </Suspense>
          </div>
          {resume && <p className="mt-2 text-xs muted">✓ = on your resume</p>}
        </section>

        <section className="card lg:col-span-2" aria-labelledby={`${id}-roles`}>
          <h2 id={`${id}-roles`} className="text-lg font-semibold">
            Roles in the dataset
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase muted">
                <tr>
                  <th scope="col" className="py-2 pr-2 font-semibold">Role</th>
                  <th scope="col" className="py-2 pr-2 text-right font-semibold">Postings</th>
                  <th scope="col" className="py-2 text-right font-semibold">Median salary*</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {trends.roles.map((r) => (
                  <tr key={r.role}>
                    <td className="py-2 pr-2">
                      <button type="button" className="text-left font-medium text-primary hover:underline dark:text-indigo-300" onClick={() => setRole(r.role)}>
                        {r.role}
                      </button>
                    </td>
                    <td className="py-2 pr-2 text-right tabular-nums">{fmt.format(r.postings)}</td>
                    <td className="py-2 text-right tabular-nums">{r.medianSalaryUsd ? `$${fmt.format(r.medianSalaryUsd)}` : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs muted">*Yearly USD, from the minority of postings that list a salary (mostly US).</p>
        </section>

        <section className="card lg:col-span-5" aria-labelledby={`${id}-month`}>
          <h2 id={`${id}-month`} className="text-lg font-semibold">
            Month by month: the top 5 skills
          </h2>
          <p className="mt-1 text-xs muted">Share of all postings in each month of {trends.source.from.slice(0, 4)} that mention the skill.</p>
          <div className="mt-4 h-72" role="img" aria-label="Line chart of monthly skill share; the same numbers are in the table below">
            <Suspense fallback={chartFallback}>
              <MonthlyLines data={points} skills={lineSkills} theme={theme} />
            </Suspense>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium">Show as table</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-xs">
                <thead className="muted">
                  <tr>
                    <th scope="col" className="py-1 pr-2">Month</th>
                    {lineSkills.map((s) => (
                      <th key={s} scope="col" className="py-1 pr-2 text-right">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={p.month}>
                      <td className="py-1 pr-2">{p.month}</td>
                      {lineSkills.map((s) => (
                        <td key={s} className="py-1 pr-2 text-right tabular-nums">
                          {(p as Record<string, unknown>)[s] as number}%
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      </div>

      <p className="mt-6 text-xs muted">
        Source:{' '}
        <a className="underline" href={trends.source.url}>
          {trends.source.name}
        </a>{' '}
        by {trends.source.author}, licensed {trends.source.license}. Postings were collected from Google job search results; the dataset covers data and
        software roles only, so skills like mobile or game development are under-represented. Precomputed at build time by{' '}
        <code>scripts/build-trends.ts</code>.
      </p>
    </>
  );
}
