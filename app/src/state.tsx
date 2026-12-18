import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { parseJobDescription, type ParsedJD } from './lib/jd';
import { parseResume, type ParsedResume } from './lib/sections';

// Resume and JD text live only in memory for this tab: nothing is stored or sent anywhere.
interface AppState {
  resumeText: string;
  resumeName: string | null;
  setResume: (text: string, name?: string | null) => void;
  jdText: string;
  setJdText: (text: string) => void;
  resume: ParsedResume | null;
  jd: ParsedJD | null;
  analyzed: { resume: ParsedResume; jd: ParsedJD } | null;
  analyze: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [resumeText, setResumeText] = useState('');
  const [resumeName, setResumeName] = useState<string | null>(null);
  const [jdText, setJdText] = useState('');
  const resume = useMemo(() => (resumeText.trim() ? parseResume(resumeText) : null), [resumeText]);
  const jd = useMemo(() => (jdText.trim() ? parseJobDescription(jdText) : null), [jdText]);
  const [analyzed, setAnalyzed] = useState<AppState['analyzed']>(null);

  const value = useMemo<AppState>(
    () => ({
      resumeText,
      resumeName,
      setResume: (text, name = null) => {
        setResumeText(text);
        setResumeName(name);
      },
      jdText,
      setJdText,
      resume,
      jd,
      analyzed,
      analyze: () => resume && jd && setAnalyzed({ resume, jd }),
    }),
    [resumeText, resumeName, jdText, resume, jd, analyzed],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppState(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState outside provider');
  return v;
}
