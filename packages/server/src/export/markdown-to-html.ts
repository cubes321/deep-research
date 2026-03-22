import { marked } from 'marked';

const CSS = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
    color: #1f2937; line-height: 1.7; max-width: 900px; margin: 0 auto;
    padding: 40px 24px; background: #fff;
  }
  h1 { font-size: 2em; margin: 1em 0 0.5em; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.3em; }
  h2 { font-size: 1.5em; margin: 1.5em 0 0.5em; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.2em; }
  h3 { font-size: 1.25em; margin: 1.2em 0 0.4em; }
  p { margin: 0.8em 0; }
  a { color: #2563eb; text-decoration: none; }
  a:hover { text-decoration: underline; }
  ul, ol { margin: 0.8em 0; padding-left: 2em; }
  li { margin: 0.3em 0; }
  blockquote {
    border-left: 4px solid #d1d5db; margin: 1em 0; padding: 0.5em 1em;
    color: #4b5563; background: #f9fafb;
  }
  code {
    background: #f3f4f6; padding: 0.15em 0.4em; border-radius: 4px;
    font-size: 0.9em; font-family: 'SFMono-Regular', Consolas, monospace;
  }
  pre {
    background: #1f2937; color: #e5e7eb; padding: 16px; border-radius: 8px;
    overflow-x: auto; margin: 1em 0; line-height: 1.5;
  }
  pre code { background: none; padding: 0; color: inherit; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; }
  th { background: #f3f4f6; font-weight: 600; }
  hr { border: none; border-top: 2px solid #e5e7eb; margin: 2em 0; }
  img { max-width: 100%; border-radius: 8px; }
  .toc { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px 24px; margin: 1.5em 0; }
  .toc h2 { border-bottom: none; margin: 0 0 0.5em; font-size: 1.1em; }
  .toc ul { list-style: none; padding-left: 0; }
  .toc li { margin: 0.3em 0; }
  .toc a { color: #4b5563; }
  .toc a:hover { color: #2563eb; }
  .toc .indent-1 { padding-left: 1.5em; }
  @media print {
    body { max-width: none; padding: 20px; }
    a { color: #1f2937; }
    pre { background: #f3f4f6; color: #1f2937; }
  }
`;

/**
 * Extract headings from markdown for table of contents generation.
 */
function extractHeadings(markdown: string): { level: number; text: string; id: string }[] {
  const headings: { level: number; text: string; id: string }[] = [];
  const lines = markdown.split('\n');
  for (const line of lines) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      headings.push({ level, text, id });
    }
  }
  return headings;
}

/**
 * Generate a table of contents HTML block from headings.
 */
function generateToc(headings: { level: number; text: string; id: string }[]): string {
  if (headings.length < 3) return ''; // Skip TOC for very short reports

  let html = '<div class="toc"><h2>Table of Contents</h2><ul>';
  for (const h of headings) {
    const indent = h.level > 1 ? ` class="indent-1"` : '';
    html += `<li${indent}><a href="#${h.id}">${h.text}</a></li>`;
  }
  html += '</ul></div>';
  return html;
}

/**
 * Convert markdown to a self-contained HTML document.
 */
export function markdownToHtml(markdown: string, title?: string): string {
  const headings = extractHeadings(markdown);
  const toc = generateToc(headings);

  // Add IDs to headings in the markdown for anchor links
  let processedMd = markdown;
  for (const h of headings) {
    const prefix = '#'.repeat(h.level);
    processedMd = processedMd.replace(
      `${prefix} ${h.text}`,
      `${prefix} <a id="${h.id}"></a>${h.text}`,
    );
  }

  const bodyHtml = marked.parse(processedMd, { async: false }) as string;
  const pageTitle = title || headings[0]?.text || 'Research Report';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageTitle}</title>
  <style>${CSS}</style>
</head>
<body>
  ${toc}
  ${bodyHtml}
</body>
</html>`;
}
