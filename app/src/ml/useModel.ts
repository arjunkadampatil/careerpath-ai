import { useEffect, useState } from 'react';
import { embeddings, type ModelStatus } from './client';

export function useModelStatus(): ModelStatus {
  const [status, setStatus] = useState(embeddings.status);
  useEffect(() => embeddings.subscribe(setStatus), []);
  return status;
}

// Runs an async computation that needs the embedding model; null until it resolves (or if it fails).
export function useAsyncValue<T>(fn: (() => Promise<T>) | null, deps: unknown[]): { value: T | null; error: string | null } {
  const [state, setState] = useState<{ value: T | null; error: string | null; key: unknown[] }>({ value: null, error: null, key: deps });
  useEffect(() => {
    if (!fn) return;
    let live = true;
    fn().then(
      (value) => live && setState({ value, error: null, key: deps }),
      (e: unknown) => live && setState({ value: null, error: e instanceof Error ? e.message : String(e), key: deps }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  const fresh = state.key.length === deps.length && state.key.every((k, i) => Object.is(k, deps[i]));
  return fresh ? state : { value: null, error: null };
}
