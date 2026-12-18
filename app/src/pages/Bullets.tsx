import { useEffect, useId, useMemo, useState } from 'react';
import { NeedResume, PageHeader, scoreColor } from '../components/ui';
import { rewriteBullet, rewriteEnabled } from '../lib/api';
import { reviewBullet, type BulletReview } from '../lib/bullets';
import { SECTION_LABELS } from '../lib/sections';
import { useAppState } from '../state';

function AiRewrite({ text }: { text: string }) {
  const [state, setState] = useState<{ busy: boolean; out: string[] | null; error: string | null }>({ busy: false, out: null, error: null });
  async function run() {
    setState({ busy: true, out: null, error: null });
    try {
      setState({ busy: false, out: await rewriteBullet(text), error: null });
    } catch (e) {
      setState({ busy: false, out: null, error: e instanceof Error ? e.message : 'Rewrite failed' });
    }
  }
  return (
    <div className="mt-3">
      <button type="button" className="btn btn-ghost min-h-8 px-3 py-1 text-xs" onClick={run} disabled={state.busy}>
        {state.busy ? 'Rewriting…' : 'Rewrite with AI'}
      </button>
      {state.error && (
        <p className="mt-2 text-xs text-rose-700 dark:text-rose-400" role="alert">
          {state.error}
        </p>
      )}
      {state.out && (
        <ul className="mt-2 space-y-1 text-sm" aria-label="AI rewrites">
          {state.out.map((r) => (
            <li key={r} className="rounded-lg bg-primary-soft px-3 py-2 dark:bg-indigo-500/10">
              {r}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BulletCard({ review, section, ai }: { review: BulletReview; section?: string; ai: boolean }) {
  const ok = review.issues.length === 0;
  return (
    <li className="card">
      <div className="flex items-start gap-3">
        <span className={`font-display text-lg font-bold tabular-nums ${scoreColor(review.score)}`} aria-label={`Score ${review.score} out of 100`}>
          {review.score}
        </span>
        <div className="min-w-0 flex-1">
          {section && <p className="text-xs font-semibold uppercase tracking-wide muted">{section}</p>}
          <p className="mt-0.5">{review.text}</p>
          {ok ? (
            <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">Strong bullet: action verb, concrete, measurable.</p>
          ) : (
            <>
              <ul className="mt-2 space-y-1 text-sm">
                {review.issues.map((i) => (
                  <li key={i.kind} className="flex gap-2">
                    <span aria-hidden="true" className="text-amber-600 dark:text-amber-400">
                      !
                    </span>
                    {i.message}
                  </li>
                ))}
              </ul>
              <div className="mt-3 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                <span className="text-xs font-semibold uppercase tracking-wide muted">Suggested shape</span>
                <p className="mt-0.5">{review.suggestion}</p>
              </div>
              {ai && <AiRewrite text={review.text} />}
            </>
          )}
        </div>
      </div>
    </li>
  );
}

export default function Bullets() {
  const { resume } = useAppState();
  const [ai, setAi] = useState(false);
  const [own, setOwn] = useState('');
  const [showStrong, setShowStrong] = useState(false);
  const id = useId();
  useEffect(() => {
    rewriteEnabled().then(setAi);
  }, []);

  const reviews = useMemo(
    () => (resume?.bullets ?? []).map((b) => ({ ...b, review: reviewBullet(b.text) })).sort((a, b) => a.review.score - b.review.score),
    [resume],
  );
  const weak = reviews.filter((r) => r.review.issues.length > 0);
  const shown = showStrong ? reviews : weak;
  const ownReview = own.trim() ? reviewBullet(own) : null;

  return (
    <>
      <PageHeader title="Bullet improver">
        Flags experience and project bullets with no numbers, weak openings ("responsible for", "worked on"), passive voice or too many words,
        and suggests a stronger shape.{ai && ' Optional AI rewrites use Gemini; only the single bullet is sent and nothing is stored.'}
      </PageHeader>

      <section className="card mb-6" aria-labelledby={`${id}-h`}>
        <h2 id={`${id}-h`} className="text-lg font-semibold">
          Check a single bullet
        </h2>
        <label htmlFor={`${id}-in`} className="sr-only">
          Bullet text
        </label>
        <input
          id={`${id}-in`}
          className="field mt-3"
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          placeholder="e.g. Responsible for working on the backend APIs"
        />
        {ownReview && (
          <ul className="mt-4">
            <BulletCard review={ownReview} ai={ai} />
          </ul>
        )}
      </section>

      {!resume ? (
        <NeedResume what="feedback on every bullet" />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm" data-testid="bullet-summary">
              <strong>{weak.length}</strong> of {reviews.length} bullets could be stronger.
            </p>
            {reviews.length > weak.length && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={showStrong} onChange={(e) => setShowStrong(e.target.checked)} className="h-4 w-4 accent-primary" />
                Show strong bullets too
              </label>
            )}
          </div>
          {reviews.length === 0 && <p className="card muted">No bullets found. Put experience and project details under clear headings, one bullet per line.</p>}
          <ul className="space-y-4">
            {shown.map((r) => (
              <BulletCard key={r.text} review={r.review} section={SECTION_LABELS[r.section]} ai={ai} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
