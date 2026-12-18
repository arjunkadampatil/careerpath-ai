export interface PdfTextItem { str: string; hasEOL?: boolean; transform?: number[] }

export const MAX_FILE_BYTES = 5 * 1024 * 1024;

// Rebuilds lines from pdf.js text items: a new line when pdf.js marks end-of-line or the baseline moves.
export function pdfItemsToText(items: PdfTextItem[]): string {
  let out = '';
  let lastY: number | undefined;
  for (const it of items) {
    const y = it.transform?.[5];
    if (lastY !== undefined && y !== undefined && Math.abs(y - lastY) > 2 && !out.endsWith('\n')) out += '\n';
    if (it.str) {
      if (out && !/[\s\n]$/.test(out) && !/^\s/.test(it.str)) out += ' ';
      out += it.str;
    }
    if (it.hasEOL) out += '\n';
    if (y !== undefined) lastY = y;
  }
  return out.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function pdfToText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
  const task = pdfjs.getDocument({ data });
  const doc = await task.promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(pdfItemsToText(content.items as PdfTextItem[]));
  }
  await task.destroy();
  return pages.join('\n\n');
}

async function docxToText(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import('mammoth')).default;
  const { value } = await mammoth.extractRawText({ arrayBuffer: data });
  return value;
}

export type FileKind = 'pdf' | 'docx' | 'txt';

export function fileKind(file: { name: string; type: string }): FileKind | null {
  const name = file.name.toLowerCase();
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf';
  if (name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return 'docx';
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) return 'txt';
  return null;
}

// Reads a resume file entirely in the browser; nothing is uploaded.
export async function fileToText(file: File): Promise<string> {
  const kind = fileKind(file);
  if (!kind) throw new Error('Unsupported file type. Use PDF, DOCX or TXT.');
  if (file.size > MAX_FILE_BYTES) throw new Error('File is larger than 5 MB.');
  const data = await file.arrayBuffer();
  const text = kind === 'pdf' ? await pdfToText(data) : kind === 'docx' ? await docxToText(data) : new TextDecoder().decode(data);
  if (!text.trim()) throw new Error(kind === 'pdf' ? 'No text found. Is this a scanned PDF? Try pasting the text instead.' : 'The file is empty.');
  return text;
}
