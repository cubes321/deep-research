import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  ExternalHyperlink,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  convertInchesToTwip,
} from 'docx';
import { marked, type Token, type Tokens } from 'marked';

/** Map markdown heading depth to docx HeadingLevel */
const HEADING_MAP: Record<number, (typeof HeadingLevel)[keyof typeof HeadingLevel]> = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
};

/**
 * Convert markdown report to a DOCX buffer.
 * Parses markdown tokens and maps them to docx primitives.
 */
export async function exportDocx(markdown: string, title?: string): Promise<Buffer> {
  const tokens = marked.lexer(markdown);
  const children: (Paragraph | Table)[] = [];

  // Title page paragraph
  if (title) {
    children.push(
      new Paragraph({
        text: title,
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
      }),
    );
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `Generated on ${new Date().toLocaleDateString()}`,
            italics: true,
            color: '888888',
            size: 20,
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
      }),
    );
  }

  for (const token of tokens) {
    switch (token.type) {
      case 'heading':
        children.push(
          new Paragraph({
            text: token.text,
            heading: HEADING_MAP[token.depth] || HeadingLevel.HEADING_4,
            spacing: { before: 240, after: 120 },
          }),
        );
        break;

      case 'paragraph':
        children.push(
          new Paragraph({
            children: parseInlineTokens(token.tokens || []),
            spacing: { after: 200 },
          }),
        );
        break;

      case 'list':
        for (let i = 0; i < token.items.length; i++) {
          const item = token.items[i];
          children.push(
            new Paragraph({
              children: parseInlineTokens(item.tokens?.flatMap((t: Token) => ('tokens' in t && t.tokens) ? t.tokens : [t]) || []),
              bullet: token.ordered ? undefined : { level: 0 },
              numbering: token.ordered ? { reference: 'default-numbering', level: 0 } : undefined,
              spacing: { after: 80 },
            }),
          );
        }
        break;

      case 'code':
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: token.text,
                font: 'Consolas',
                size: 18,
              }),
            ],
            spacing: { before: 200, after: 200 },
            indent: { left: convertInchesToTwip(0.5) },
          }),
        );
        break;

      case 'blockquote':
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: token.text || (token.tokens?.map((t: { raw?: string }) => t.raw).join('') || ''),
                italics: true,
                color: '666666',
              }),
            ],
            indent: { left: convertInchesToTwip(0.5) },
            spacing: { before: 200, after: 200 },
          }),
        );
        break;

      case 'table':
        children.push(buildTable(token as Tokens.Table));
        break;

      case 'hr':
        children.push(
          new Paragraph({
            children: [new TextRun({ text: '' })],
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 6, color: 'CCCCCC' },
            },
            spacing: { before: 300, after: 300 },
          }),
        );
        break;

      case 'space':
        break;

      default:
        // Fallback: render raw text
        if ('text' in token && token.text) {
          children.push(
            new Paragraph({
              text: token.text as string,
              spacing: { after: 200 },
            }),
          );
        }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
              left: convertInchesToTwip(1),
              right: convertInchesToTwip(1),
            },
          },
        },
        children,
      },
    ],
    numbering: {
      config: [
        {
          reference: 'default-numbering',
          levels: [
            {
              level: 0,
              format: 'decimal' as const,
              text: '%1.',
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

/**
 * Parse inline markdown tokens into docx TextRuns.
 */
function parseInlineTokens(tokens: Token[]): (TextRun | ExternalHyperlink)[] {
  const runs: (TextRun | ExternalHyperlink)[] = [];

  for (const token of tokens) {
    switch (token.type) {
      case 'text':
        runs.push(new TextRun({ text: token.text }));
        break;
      case 'strong':
        runs.push(new TextRun({ text: token.text, bold: true }));
        break;
      case 'em':
        runs.push(new TextRun({ text: token.text, italics: true }));
        break;
      case 'codespan':
        runs.push(
          new TextRun({
            text: token.text,
            font: 'Consolas',
            size: 18,
            color: '333333',
          }),
        );
        break;
      case 'link':
        runs.push(
          new ExternalHyperlink({
            children: [
              new TextRun({
                text: token.text,
                style: 'Hyperlink',
                color: '2563EB',
                underline: { type: 'single' as const },
              }),
            ],
            link: token.href,
          }),
        );
        break;
      default:
        if ('text' in token && token.text) {
          runs.push(new TextRun({ text: token.text as string }));
        } else if ('raw' in token && token.raw) {
          runs.push(new TextRun({ text: token.raw as string }));
        }
    }
  }

  return runs;
}

/**
 * Build a docx Table from a marked table token.
 */
function buildTable(token: Tokens.Table): Table {
  const headerRow = new TableRow({
    children: token.header.map(
      (cell) =>
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: cell.text, bold: true })],
            }),
          ],
          width: { size: 100 / token.header.length, type: WidthType.PERCENTAGE },
        }),
    ),
  });

  const dataRows = token.rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: cell.text })],
                }),
              ],
            }),
        ),
      }),
  );

  return new Table({
    rows: [headerRow, ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
  });
}
