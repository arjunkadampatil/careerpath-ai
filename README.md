# CareerPath AI

[![Live demo](https://img.shields.io/badge/demo-careerpath--arjunkadam.vercel.app-4F46E5?logo=vercel&logoColor=white)](https://careerpath-arjunkadam.vercel.app)
[![CI](https://github.com/arjunkadampatil/careerpath-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/arjunkadampatil/careerpath-ai/actions/workflows/ci.yml)
![Unit tests](https://img.shields.io/badge/unit%20tests-65%20passing-brightgreen)
![Coverage](https://img.shields.io/badge/coverage-94%25-brightgreen)
![Lighthouse](https://img.shields.io/badge/Lighthouse-90%2B%20all%20pages-brightgreen)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**A resume analyzer and job-description matcher that runs entirely in your browser: an ATS-style match score, missing skills, best-fit roles and stronger bullets, without your resume ever leaving your device.**

**Live demo:** https://careerpath-arjunkadam.vercel.app (try **Use sample resume** + **Use sample job**, or upload your own; it is processed only in your browser)

![Match results: score, matched and missing skills, section breakdown](docs/screenshots/analyze-results-light.png)

## Why it is built this way

Free hosting tiers cannot run an ML model server (Hugging Face Spaces are now paid; Render's free tier has 512 MB RAM). So the machine learning runs **in the browser**:
the site is static, the embedding model is a 23 MB quantized ONNX file served next to the page, and inference runs in a Web Worker using WebAssembly. This
also gives the app its main promise: **resumes are parsed and scored on the user's device and are never uploaded.**

## Features

| | |
|---|---|
| **Resume parsing** | Upload a PDF (pdf.js) or DOCX (mammoth), or paste text. Detects sections (summary, experience, projects, skills, education, certifications, achievements), contact details and bullet points, and joins PDF lines that wrap. |
| **Skill extraction** | A curated taxonomy of **970 tech skills with 1,543 aliases in 19 categories** ("React.js" = React, "JS" = JavaScript, "k8s" = Kubernetes). Longest match wins ("React Native" is not also "React"), symbol-aware boundaries ("C" is not "C++", "R" is not "R&D"), and case-sensitive rules for everyday words ("Go to market", "Excel at", "Spring 2024"). |
| **ATS match score** | Combines **skill overlap** (must-haves count double), **semantic similarity** (all-MiniLM-L6-v2 via transformers.js) and **TF-IDF cosine**. Shows the overall score, a per-section breakdown, matched skills, missing must-have vs nice-to-have skills, and a keyword-density check that flags missing and stuffed keywords. |
| **JD understanding** | Splits job requirements into must-have and nice-to-have from headings ("Requirements", "Preferred", "Nice to have") and inline phrases ("is a plus"). Ignores "About us", benefits and legal boilerplate. |
| **Role recommender** | Ranks **26 tech roles** (SDE, Frontend, Backend, Full-Stack, Data Analyst, Data Scientist, ML, AI/LLM, Data Engineer, DevOps, SRE, Cloud, QA, Android, iOS, Flutter/React Native, Security, UI/UX, PM, BA, Embedded, Game, Blockchain, Java, Python, .NET) by skill coverage plus semantic similarity. The best fit gets a **skill-gap roadmap with free learning links** for each missing skill. |
| **Bullet improver** | Rule-based checks for bullets with no numbers, weak openings ("responsible for", "worked on", "helped"), passive voice, first-person pronouns, filler words and length, with a suggested rewrite shape. An optional **Rewrite with AI** button (Gemini) appears only when the server has a key. |
| **Trending skills** | Top skills per role, global or India, monthly trends and median salaries, precomputed from **785,741 job postings from 2023** (Apache-2.0 dataset, cited below), with Recharts charts and a table view. |
| **Polish** | Light and dark mode, responsive down to 360 px, keyboard and screen-reader friendly, Lighthouse 90+ on every page, strict Content Security Policy, no third-party requests. |

<table>
<tr>
<td><img src="docs/screenshots/roles.png" alt="Roles page with the best-fit role and all roles ranked"></td>
<td><img src="docs/screenshots/bullets.png" alt="Bullet improver flagging weak bullets with suggestions"></td>
</tr>
<tr>
<td><img src="docs/screenshots/trends.png" alt="Trending skills bar chart and roles table"></td>
<td><img src="docs/screenshots/analyze-results-dark.png" alt="Match results in dark mode"></td>
</tr>
</table>

<p align="center"><img src="docs/screenshots/mobile-score.png" alt="Match score on a 360 px wide phone" width="240"></p>

## Architecture

```mermaid
flowchart LR
  subgraph Browser["User's browser (nothing leaves this box)"]
    UI["React UI<br/>Analyze · Roles · Bullets · Trends · About"]
    Parse["Parsing<br/>pdf.js worker · mammoth"]
    Lib["Scoring library (pure TS)<br/>sections · skills taxonomy · JD split<br/>TF-IDF · density · roles · bullets"]
    Worker["Web Worker<br/>transformers.js + onnxruntime-web (WASM)<br/>all-MiniLM-L6-v2 q8"]
    Cache[("Cache Storage<br/>model + WASM")]
    UI --> Parse --> Lib
    UI --> Lib
    Lib <-- "embed(texts) / vectors" --> Worker
    Worker <--> Cache
  end
  subgraph Vercel["Vercel (static + 1 function)"]
    Static["Static files<br/>app · /models (23 MB) · /ort (WASM)<br/>skills / roles / trends JSON"]
    Fn["/api/rewrite<br/>(optional, rate-limited)"]
  end
  Gemini["Gemini API<br/>gemini-flash-latest"]
  Static -- "first visit, then cached" --> Browser
  UI -- "one bullet, only on click" --> Fn --> Gemini
  CSV[("data_jobs CSV<br/>785k postings")] -. "build-time script" .-> Static
```

How a match is scored:

1. **Skill overlap (40%)**: JD skills found in the resume, must-haves weighted 2 and nice-to-haves 1.
2. **Semantic similarity (35%)**: resume and JD are split into chunks of up to 60 words and embedded. Each JD chunk takes the cosine of its closest resume chunk and the results are averaged ("is every part of the job covered somewhere?"). Raw cosines between 0.25 and 0.75 map onto 0-100.
3. **Keyword match (25%)**: TF-IDF cosine with sublinear term frequency. The 26 role descriptions act as a background corpus, so generic words carry little weight.

Until the model has loaded (or if it fails), the score uses the other parts and reweights them, so a result appears immediately. The ranges and weights are fixed priors chosen before the evaluation and were **not tuned on the evaluation set**.

## Evaluation

> **The data is synthetic.** I wrote 10 resumes and 10 job descriptions for this test ([`app/eval/data.ts`](app/eval/data.ts)); people and companies are fictional. It shows that the score separates matches from mismatches; it is not evidence about real hiring outcomes.

There are 20 labelled pairs. The 10 **good** pairs match each resume with the job written for it. The 10 **poor** pairs match each resume with a job from a different track. The script runs the app's own scoring code, with the same model running in Node ([`app/eval/run.ts`](app/eval/run.ts), `npm run eval`).

| Metric | Result |
|---|---|
| Good pairs, overall score | **83.0 ± 9.6** (min 63, max 97) |
| Poor pairs, overall score | **2.2 ± 2.1** (min 0, max 7) |
| ROC-AUC (overall / skills / semantic / keywords) | **1.00** / 1.00 / 1.00 / 1.00 |
| Best-threshold accuracy | 20/20 (any threshold from 8 to 63) |
| Right job ranked #1 among all 10 jobs | **10 / 10 resumes** |
| Hardest wrong job (full 10×10 matrix) | scores 23.0 ± 7.1, max 37; the right job leads by **at least 26 points** |

The closest call is the Data Scientist resume. It scores 63 for its own job and 37 for the Data Analyst job, which is a fair reflection of how much those roles overlap.
Perfect separation on cross-track pairs is expected. The harder and more useful check is the adjacent-role margin in the last row.
Per-pair numbers are in [`app/eval/results.md`](app/eval/results.md). Limitations: a small sample, short and clean documents, and one author writing both sides.

## Tech stack

| Area | Tools |
|---|---|
| App | React 19, TypeScript 6, Vite 8, React Router 7, Tailwind CSS 4 (Inter / Plus Jakarta Sans, primary `#4F46E5`, accent `#06B6D4`, 12 px radius) |
| ML in the browser | transformers.js 4 (`Xenova/all-MiniLM-L6-v2`, 8-bit quantized ONNX), onnxruntime-web WASM, Web Worker |
| Parsing | pdfjs-dist 6, mammoth |
| Charts | Recharts 3 (lazy-loaded) |
| Serverless | Vercel Function (Web `Request`/`Response`), Gemini REST API |
| Data pipeline | Node + csv-parse streaming over the 231 MB CSV |
| Testing | Vitest + Testing Library + V8 coverage, Playwright (real Chrome, production build), Lighthouse |
| CI | GitHub Actions: lint, typecheck, unit tests with coverage, evaluation, build, Playwright |

## Run locally

Needs Node 22+.

```bash
git clone https://github.com/arjunkadampatil/careerpath-ai.git
cd careerpath-ai/app
npm ci
npm run dev            # http://localhost:5173  (copies the ORT WASM runtime into public/ort first)
```

Production build and preview (this is what the e2e tests run against):

```bash
npm run build && npm run preview   # http://localhost:4175
```

The model files are committed in `app/public/models`. `npm run data:model` downloads them again from Hugging Face if needed.

### Environment variables

| Variable | Where | Required | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | Vercel project (server only) | No | Turns on **Rewrite with AI**. Without it, `/api/rewrite` reports `enabled: false` and the button stays hidden. Free key: https://aistudio.google.com/apikey |

Copy `app/.env.example` to `app/.env` for local use; `vite dev` and `vite preview` serve the same function. The key is never sent to the browser.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `preview` | Vite dev server, production build, preview on port 4175 |
| `npm run lint` / `typecheck` | ESLint, `tsc -b` |
| `npm test` | Vitest unit and component tests |
| `npm run test:e2e` | Playwright smoke tests against the production build |
| `npm run eval` | Scores the synthetic pairs and writes `eval/results.{json,md}` and `src/data/eval.json` |
| `npm run data:trends` | Downloads the dataset once (cached, git-ignored) and rebuilds `src/data/trends.json` |
| `npx tsx scripts/build-skills.ts` | Rebuilds `src/data/skills.json` from the editable `scripts/skills.txt` |
| `npm run data:fixtures` | Regenerates the sample resume PDF (via Chrome) and DOCX |
| `npm run screenshots` | Regenerates the README screenshots from a running preview |

## API

The one server endpoint is optional. It never logs or stores text, and only the single bullet the user clicked is sent.

### `GET /api/rewrite`

```json
{ "enabled": true }
```

### `POST /api/rewrite`

Request:

```json
{ "bullet": "Worked on the checkout API", "role": "Backend Developer" }
```

Response `200`:

```json
{ "rewrites": ["Built the checkout API ... [X%] ...", "...", "..."] }
```

| Status | When |
|---|---|
| 400 | Invalid JSON or empty `bullet` |
| 413 | `bullet` longer than 400 characters |
| 429 | More than 8 requests in 10 minutes from one IP (in-memory, per instance; `Retry-After: 600`) |
| 502 | Gemini failed or returned something other than the expected JSON |
| 503 | `GEMINI_API_KEY` not set |

The prompt asks for three rewrites. They must start with a strong verb, keep every original fact, and use placeholders such as `[X%]` instead of inventing numbers. Gemini returns them as JSON via `responseSchema`.

## Tests

| Suite | Count | What it covers |
|---|---|---|
| Vitest unit tests | 59 | Text helpers, skill extraction (aliases, boundaries, ambiguous words), section and bullet parsing, PDF line rebuilding, JD must/nice split, TF-IDF, match scoring and reweighting, keyword density, role ranking, bullet rules, the API (validation, rate limit, mocked Gemini) |
| Vitest component tests | 6 | Analyze flow without the model, Roles with the sample, Bullets with and without AI, About, 404 |
| Playwright | 3 tests × 2 viewports | **Production build in real Chrome** at desktop and 360 px: uploads the sample **PDF**, pastes a JD, waits for the score and the in-browser semantic score, parses a DOCX, visits every page, and fails on any page error, console error or horizontal overflow. Runs under the production CSP. |

Coverage (lib + API): **94.6% lines**, 90.0% branches.

Lighthouse (production build, mobile / desktop, performance · accessibility · best practices · SEO):

| Page | Mobile | Desktop |
|---|---|---|
| Analyze | 97 · 100 · 100 · 100 | 100 · 100 · 100 · 100 |
| Roles | 98 · 100 · 100 · 100 | 100 · 100 · 100 · 100 |
| Bullets | 98 · 100 · 100 · 100 | 100 · 100 · 100 · 100 |
| Trends | 90 · 100 · 100 · 100 | 97 · 100 · 100 · 100 |
| About | 98 · 100 · 100 · 100 | 100 · 100 · 100 · 100 |

## Data, model and licences

- **Job postings:** [`lukebarousse/data_jobs`](https://huggingface.co/datasets/lukebarousse/data_jobs) by Luke Barousse, **Apache-2.0**. 785,741 postings from 2023, collected from Google job search results. It covers data and software roles only (10 standardised titles), so the Trends page is strongest for data roles. Only aggregated counts are shipped (`src/data/trends.json`, 25 KB).
- **Model:** [`Xenova/all-MiniLM-L6-v2`](https://huggingface.co/Xenova/all-MiniLM-L6-v2), the ONNX export of [`sentence-transformers/all-MiniLM-L6-v2`](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2), **Apache-2.0**.
- **Skill taxonomy, role profiles and learning links:** curated for this project. Links point to free official docs and courses (MDN, react.dev, Kaggle Learn, roadmap.sh and others).

## Roadmap

- [ ] Multi-page PDF layouts with columns (reading order by x position)
- [ ] Export the analysis as a PDF report
- [ ] A "tailor my summary" helper using the matched and missing skills
- [ ] A larger, independently labelled evaluation set (real anonymised resumes with recruiter labels)
- [ ] Optional WebGPU backend for faster embedding on supported browsers
- [ ] Redirect the old Career Path Finder URL (carrierpathfinder.netlify.app) here

## Team & credits

Solo project by **Arjun Kadam** ([@arjunkadampatil](https://github.com/arjunkadampatil)).

It replaces my earlier **Career Path Finder** (carrierpathfinder.netlify.app), whose source code no longer exists. This version is a full rebuild from scratch:
in-browser parsing and ML, the 970-skill taxonomy, ATS-style scoring with an evaluation, the role recommender with roadmaps, the bullet improver,
the trends page built from a public dataset, tests, CI and deploy config.

Thanks to Luke Barousse for publishing the job-postings dataset, and to the sentence-transformers, transformers.js and ONNX Runtime projects.

## Licence

[MIT](LICENSE) © 2026 Arjun Kadam
