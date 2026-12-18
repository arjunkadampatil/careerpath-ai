// Renders the sample resume to public/samples as PDF (via Chrome) and DOCX, for the upload demo and the e2e test.
import { chromium } from '@playwright/test';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { mkdirSync, writeFileSync } from 'node:fs';
import { SAMPLE_RESUME } from '../src/data/samples';

const out = new URL('../public/samples/', import.meta.url);
mkdirSync(out, { recursive: true });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const isHeading = (l: string) => /^[A-Z][A-Z ]{3,}$/.test(l.trim());
const lines = SAMPLE_RESUME.trim().split('\n');

const html = `<!doctype html><html><head><style>
body{font-family:Arial,sans-serif;font-size:10.5pt;margin:0;color:#111}
h1{font-size:18pt;margin:0 0 4px} h2{font-size:11pt;border-bottom:1px solid #999;margin:14px 0 6px;letter-spacing:.05em}
p{margin:2px 0} ul{margin:2px 0 6px 18px;padding:0} li{margin:1px 0}
</style></head><body>${(() => {
  let h = `<h1>${esc(lines[0])}</h1><p>${esc(lines[1])}</p>`;
  let inList = false;
  for (const l of lines.slice(2)) {
    const bullet = l.startsWith('- ');
    if (inList && !bullet) { h += '</ul>'; inList = false; }
    if (!l.trim()) continue;
    if (isHeading(l)) h += `<h2>${esc(l)}</h2>`;
    else if (bullet) { if (!inList) { h += '<ul>'; inList = true; } h += `<li>${esc(l.slice(2))}</li>`; }
    else h += `<p>${esc(l)}</p>`;
  }
  return h + (inList ? '</ul>' : '');
})()}</body></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
await page.setContent(html);
writeFileSync(new URL('sample-resume.pdf', out), await page.pdf({ format: 'A4', margin: { top: '14mm', bottom: '14mm', left: '16mm', right: '16mm' } }));
await browser.close();

const doc = new Document({
  sections: [{
    children: lines.map((l) => {
      if (l === lines[0]) return new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(l)] });
      if (isHeading(l)) return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(l)] });
      if (l.startsWith('- ')) return new Paragraph({ bullet: { level: 0 }, children: [new TextRun(l.slice(2))] });
      return new Paragraph({ children: [new TextRun(l)] });
    }),
  }],
});
writeFileSync(new URL('sample-resume.docx', out), await Packer.toBuffer(doc));
console.log('wrote public/samples/sample-resume.{pdf,docx}');
