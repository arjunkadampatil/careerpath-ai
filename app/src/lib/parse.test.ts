import { describe, expect, it } from 'vitest';
import { fileKind, fileToText, MAX_FILE_BYTES, pdfItemsToText } from './parse';

describe('pdfItemsToText', () => {
  it('rebuilds lines from end-of-line flags and baseline changes', () => {
    const text = pdfItemsToText([
      { str: 'EXPERIENCE', hasEOL: true, transform: [1, 0, 0, 1, 50, 700] },
      { str: 'Built a', transform: [1, 0, 0, 1, 50, 680] },
      { str: 'dashboard', transform: [1, 0, 0, 1, 90, 680] },
      { str: 'Second line', transform: [1, 0, 0, 1, 50, 660] },
    ]);
    expect(text).toBe('EXPERIENCE\nBuilt a dashboard\nSecond line');
  });
});

describe('fileKind', () => {
  it('detects by MIME type or extension', () => {
    expect(fileKind({ name: 'cv.PDF', type: '' })).toBe('pdf');
    expect(fileKind({ name: 'cv.docx', type: '' })).toBe('docx');
    expect(fileKind({ name: 'cv.txt', type: 'text/plain' })).toBe('txt');
    expect(fileKind({ name: 'cv.png', type: 'image/png' })).toBeNull();
  });
});

describe('fileToText', () => {
  it('reads plain text files', async () => {
    expect(await fileToText(new File(['Skills: Python'], 'cv.txt', { type: 'text/plain' }))).toBe('Skills: Python');
  });

  it('rejects unsupported, empty and oversized files', async () => {
    await expect(fileToText(new File(['x'], 'cv.png', { type: 'image/png' }))).rejects.toThrow('Unsupported');
    await expect(fileToText(new File([' '], 'cv.txt'))).rejects.toThrow('empty');
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'cv.txt');
    await expect(fileToText(big)).rejects.toThrow('5 MB');
  });
});
