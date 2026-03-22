import puppeteer from 'puppeteer';
import { markdownToHtml } from './markdown-to-html.js';

/**
 * Convert markdown report to a PDF buffer using Puppeteer.
 * Generates an A4 PDF with headers, footers, and proper margins.
 */
export async function exportPdf(markdown: string, title?: string): Promise<Buffer> {
  const html = markdownToHtml(markdown, title);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '60px',
        bottom: '60px',
        left: '50px',
        right: '50px',
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size: 9px; color: #9ca3af; width: 100%; text-align: center; padding: 0 50px;">
          ${title || 'Research Report'}
        </div>
      `,
      footerTemplate: `
        <div style="font-size: 9px; color: #9ca3af; width: 100%; text-align: center; padding: 0 50px;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>
      `,
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}
