import { useId, useRef, useState } from 'react';
import { SAMPLE_RESUME } from '../data/samples';
import { fileToText } from '../lib/parse';
import { SECTION_LABELS } from '../lib/sections';
import { useAppState } from '../state';

export default function ResumeInput() {
  const { resumeText, resumeName, setResume, resume } = useAppState();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  async function load(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setResume(await fileToText(file), file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const found = resume ? Object.keys(resume.sections).filter((k) => k !== 'header' && k !== 'other') : [];

  return (
    <section className="card flex flex-col gap-3" aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${id}-h`} className="text-lg font-semibold">
          1. Your resume
        </h2>
        <button type="button" className="btn btn-ghost min-h-8 px-3 py-1 text-xs" onClick={() => setResume(SAMPLE_RESUME, 'sample resume')}>
          Use sample resume
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          load(e.dataTransfer.files[0]);
        }}
        className={`rounded-card border-2 border-dashed p-4 text-center text-sm transition-colors ${
          dragging ? 'border-primary bg-primary-soft dark:bg-indigo-500/10' : 'border-slate-300 dark:border-slate-700'
        }`}
      >
        <label htmlFor={`${id}-file`} className="btn btn-primary cursor-pointer">
          {busy ? 'Reading…' : 'Upload PDF or DOCX'}
        </label>
        <input
          ref={inputRef}
          id={`${id}-file`}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          className="sr-only"
          onChange={(e) => load(e.target.files?.[0])}
          disabled={busy}
          data-testid="resume-file"
        />
        <p className="mt-2 muted">or drop a file here, or paste the text below. Read locally, never uploaded.</p>
      </div>
      {error && (
        <p className="text-sm text-rose-700 dark:text-rose-400" role="alert">
          {error}
        </p>
      )}

      <label htmlFor={`${id}-text`} className="text-sm font-medium">
        Resume text {resumeName && <span className="font-normal muted">(from {resumeName}, editable)</span>}
      </label>
      <textarea
        id={`${id}-text`}
        className="field min-h-56 font-mono text-xs leading-relaxed"
        value={resumeText}
        onChange={(e) => setResume(e.target.value, resumeName)}
        placeholder="Paste your resume here…"
        spellCheck={false}
      />
      {resume && (
        <p className="text-xs muted" data-testid="resume-summary">
          {resume.words} words · sections found: {found.length ? found.map((k) => SECTION_LABELS[k as keyof typeof SECTION_LABELS]).join(', ') : 'none'}
        </p>
      )}
    </section>
  );
}
