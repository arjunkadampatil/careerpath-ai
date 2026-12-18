import { Link } from 'react-router';
import { PageHeader } from '../components/ui';
import evalData from '../data/eval.json';
import { WEIGHTS } from '../lib/match';
import { ROLES } from '../lib/roles';
import { SKILLS } from '../lib/skills';

interface EvalSummary { pending?: boolean; pairs?: number; auc?: number; good?: { mean: number; sd: number }; poor?: { mean: number; sd: number }; top1?: number; resumes?: number; minMargin?: number }

const e = evalData as EvalSummary;
const pct = (w: number) => `${Math.round(w * 100)}%`;

export default function About() {
  return (
    <>
      <PageHeader title="How CareerPath AI works">
        A resume analyzer that runs where your resume already is: in your browser. No account, no upload, no server-side storage.
      </PageHeader>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="privacy-h">
          <h2 id="privacy-h" className="text-lg font-semibold">
            Privacy by design
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            <li>PDF and DOCX files are read in the page with pdf.js and mammoth. The file is never sent anywhere.</li>
            <li>The semantic model (all-MiniLM-L6-v2, 23 MB, quantized) is served by this site and runs in a Web Worker with WebAssembly, then stays cached in your browser.</li>
            <li>Nothing is saved: close the tab and the text is gone.</li>
            <li>The only network call with your text is the optional "Rewrite with AI" button, which sends a single bullet (not your resume) to Gemini and stores nothing.</li>
          </ul>
        </section>

        <section className="card" aria-labelledby="score-h">
          <h2 id="score-h" className="text-lg font-semibold">
            The match score
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <strong>Skill overlap ({pct(WEIGHTS.skills)}):</strong> {SKILLS.length} tech skills with aliases ("React.js" = React, "k8s" = Kubernetes). Skills under
              "Requirements" are must-haves and count double; "Nice to have" or "is a plus" are optional.
            </li>
            <li>
              <strong>Semantic similarity ({pct(WEIGHTS.semantic)}):</strong> both texts are split into chunks and embedded with MiniLM; each job chunk takes its
              closest resume chunk, so the score asks "is every part of this job covered somewhere?".
            </li>
            <li>
              <strong>Keyword match ({pct(WEIGHTS.keywords)}):</strong> TF-IDF cosine similarity, with role descriptions as the background corpus so generic words count
              for little. This is closest to what a classic ATS does.
            </li>
          </ul>
          <p className="mt-3 text-xs muted">Until the model has loaded, the score uses the other two parts and reweights them.</p>
        </section>

        <section className="card" aria-labelledby="eval-h">
          <h2 id="eval-h" className="text-lg font-semibold">
            Does the score work?
          </h2>
          {e.pending ? (
            <p className="mt-3 text-sm muted">Evaluation results will appear here after running npm run eval.</p>
          ) : (
            <>
              <p className="mt-3 text-sm">
                On {e.pairs} labelled resume/job pairs (<strong>synthetic</strong>, written for this test), matching pairs scored {e.good!.mean} ± {e.good!.sd} and
                mismatched pairs {e.poor!.mean} ± {e.poor!.sd}.
              </p>
              <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-card bg-slate-100 p-3 dark:bg-slate-800">
                  <dt className="text-xs muted">ROC-AUC</dt>
                  <dd className="font-display text-xl font-bold">{e.auc}</dd>
                </div>
                <div className="rounded-card bg-slate-100 p-3 dark:bg-slate-800">
                  <dt className="text-xs muted">Smallest lead over best wrong job</dt>
                  <dd className="font-display text-xl font-bold">{e.minMargin} pts</dd>
                </div>
                <div className="rounded-card bg-slate-100 p-3 dark:bg-slate-800">
                  <dt className="text-xs muted">Right job ranked #1</dt>
                  <dd className="font-display text-xl font-bold">
                    {e.top1}/{e.resumes}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs muted">
                A small synthetic set: it shows the score separates matches from mismatches, including adjacent roles such as Data Analyst vs Data Scientist. It
                says nothing about real hiring outcomes.
              </p>
            </>
          )}
        </section>

        <section className="card" aria-labelledby="more-h">
          <h2 id="more-h" className="text-lg font-semibold">
            Also inside
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
            <li>
              <Link className="text-primary underline dark:text-indigo-300" to="/roles">
                Role recommender
              </Link>
              : {ROLES.length} tech roles ranked against your resume, with a skill-gap roadmap and free learning links for the best fit.
            </li>
            <li>
              <Link className="text-primary underline dark:text-indigo-300" to="/bullets">
                Bullet improver
              </Link>
              : rule-based checks for missing numbers, weak verbs, passive voice and length.
            </li>
            <li>
              <Link className="text-primary underline dark:text-indigo-300" to="/trends">
                Trending skills
              </Link>
              : top skills per role from a public dataset of 2023 job postings (Apache-2.0).
            </li>
          </ul>
          <p className="mt-4 text-sm muted">
            Rebuilt from scratch in 2026 as the successor to my earlier Career Path Finder. Built by Arjun Kadam.{' '}
            <a className="text-primary underline dark:text-indigo-300" href="https://github.com/arjunkadampatil/careerpath-ai">
              Source and evaluation on GitHub
            </a>
            .
          </p>
        </section>
      </div>
    </>
  );
}
