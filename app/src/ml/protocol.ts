export type WorkerRequest = { type: 'load' } | { type: 'embed'; id: number; texts: string[] };

export type WorkerResponse =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready' }
  | { type: 'result'; id: number; vectors: number[][] }
  | { type: 'error'; id?: number; message: string };
