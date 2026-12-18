import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { embeddings } from '../ml/client';
import { useModelStatus } from '../ml/useModel';
import { SAMPLE_RESUME } from '../data/samples';
import { useAppState } from '../state';

// eslint-disable-next-line react-refresh/only-export-components
export function scoreColor(score: number): string {
  if (score >= 70) return 'text-emerald-700 dark:text-emerald-400';
  if (score >= 45) return 'text-amber-700 dark:text-amber-400';
  return 'text-rose-700 dark:text-rose-400';
}

const STROKE: Record<string, string> = { good: '#10b981', mid: '#f59e0b', low: '#f43f5e' };

export function ScoreRing({ score, label, size = 140 }: { score: number; label: string; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const stroke = score >= 70 ? STROKE.good : score >= 45 ? STROKE.mid : STROKE.low;
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${score} out of 100`}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-slate-200 dark:stroke-slate-800" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" stroke={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="text-center" aria-hidden="true">
        <div className={`font-display text-4xl font-bold ${scoreColor(score)}`} data-testid="overall-score">
          {score}
        </div>
        <div className="text-xs muted">/ 100</div>
      </div>
    </div>
  );
}

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
      <div className="h-full rounded-full bg-primary dark:bg-indigo-400" style={{ width: `${value}%` }} />
    </div>
  );
}

const CHIP: Record<string, string> = {
  match: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30',
  must: 'bg-rose-50 text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30',
  nice: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30',
  neutral: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

export function Chips({ items, tone, empty }: { items: string[]; tone: keyof typeof CHIP; empty: string }) {
  if (!items.length) return <p className="text-sm muted">{empty}</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((s) => (
        <li key={s} className={`chip ${CHIP[tone]}`}>
          {s}
        </li>
      ))}
    </ul>
  );
}

export function ModelStatusLine() {
  const status = useModelStatus();
  if (status.state === 'ready') return <p className="text-xs muted">Semantic model loaded (all-MiniLM-L6-v2, running locally).</p>;
  if (status.state === 'loading')
    return (
      <p className="text-xs muted" role="status">
        Loading the semantic model in your browser{status.progress > 0 ? ` (${Math.round(status.progress * 100)}%)` : ''}… first time only, about 23 MB, then cached.
      </p>
    );
  if (status.state === 'error')
    return (
      <p className="text-xs text-rose-700 dark:text-rose-400" role="alert">
        Semantic model failed to load ({status.message}). Scores use skills and keywords only.{' '}
        <button type="button" className="underline" onClick={() => embeddings.load()}>
          Retry
        </button>
      </p>
    );
  return null;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {children && <p className="mt-2 max-w-3xl muted">{children}</p>}
    </div>
  );
}

export function NeedResume({ what }: { what: string }) {
  const { setResume } = useAppState();
  return (
    <div className="card text-center">
      <p className="muted">Add a resume on the Analyze page to see {what}.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-primary">
          Add my resume
        </Link>
        <button type="button" className="btn btn-ghost" onClick={() => setResume(SAMPLE_RESUME, 'sample resume')}>
          Try the sample resume
        </button>
      </div>
    </div>
  );
}
