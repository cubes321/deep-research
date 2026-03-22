import { Router } from 'express';
import { createSession, getSession, listSessions, deleteSession } from '../db/repository.js';
import { markdownToHtml } from '../export/markdown-to-html.js';
import { exportPdf } from '../export/export-pdf.js';
import { exportDocx } from '../export/export-docx.js';

const router = Router();

router.post('/research', (req, res) => {
  const { query, model, config } = req.body;
  if (!query || !model) {
    res.status(400).json({ error: 'query and model are required' });
    return;
  }
  const session = createSession(query, model, config);
  res.status(201).json({ session });
});

router.get('/research', (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const result = listSessions(page, limit);
  res.json(result);
});

router.get('/research/:id', (req, res) => {
  const session = getSession(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  res.json({ session });
});

router.delete('/research/:id', (req, res) => {
  const deleted = deleteSession(req.params.id);
  res.json({ success: deleted });
});

router.get('/research/:id/export', async (req, res) => {
  const format = req.query.format as string;
  if (!['pdf', 'html', 'docx'].includes(format)) {
    res.status(400).json({ error: 'format must be one of: pdf, html, docx' });
    return;
  }

  const session = getSession(req.params.id);
  if (!session) {
    res.status(404).json({ error: 'Session not found' });
    return;
  }
  if (!session.report) {
    res.status(400).json({ error: 'No report available to export' });
    return;
  }

  const title = `Research: ${session.query.slice(0, 80)}`;

  try {
    switch (format) {
      case 'html': {
        const html = markdownToHtml(session.report, title);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="research-report.html"`);
        res.send(html);
        break;
      }
      case 'pdf': {
        const pdf = await exportPdf(session.report, title);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="research-report.pdf"`);
        res.send(pdf);
        break;
      }
      case 'docx': {
        const docx = await exportDocx(session.report, title);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="research-report.docx"`);
        res.send(docx);
        break;
      }
    }
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to generate export' });
  }
});

export { router as researchRouter };
