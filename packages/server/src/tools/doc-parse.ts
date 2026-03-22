import fs from 'fs';
import path from 'path';
import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';

const MAX_CONTENT_LENGTH = 4000;

export const parseDocumentDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'parse_document',
    description: 'Parse an uploaded document (PDF, DOCX, TXT) and extract its text content.',
    parameters: {
      type: 'object',
      properties: {
        file_path: { type: 'string', description: 'Path to the uploaded file' },
      },
      required: ['file_path'],
    },
  },
};

export const parseDocumentHandler: ToolHandler = async (args) => {
  const filePath = args.file_path as string;

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const ext = path.extname(filePath).toLowerCase();
  let text = '';

  if (ext === '.pdf') {
    const pdfParse = (await import('pdf-parse')).default;
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    text = data.text;
  } else if (ext === '.docx' || ext === '.doc') {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ path: filePath });
    text = result.value;
  } else {
    // Plain text files
    text = fs.readFileSync(filePath, 'utf-8');
  }

  // Clean and truncate
  text = text.replace(/\s+/g, ' ').trim();
  const fullLength = text.length;
  if (text.length > MAX_CONTENT_LENGTH) {
    text = text.slice(0, MAX_CONTENT_LENGTH) + '... [truncated]';
  }

  return {
    file: path.basename(filePath),
    content: text,
    length: fullLength,
    truncated: fullLength > MAX_CONTENT_LENGTH,
  };
};

export const extractSectionsDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'extract_sections',
    description: 'Split document text into sections by headings or structural markers.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The document text to split into sections' },
      },
      required: ['text'],
    },
  },
};

export const extractSectionsHandler: ToolHandler = async (args) => {
  const text = args.text as string;

  // Split by common heading patterns
  const sections: { heading: string; content: string }[] = [];
  const lines = text.split('\n');
  let currentHeading = 'Introduction';
  let currentContent: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Detect headings: markdown-style, numbered sections, ALL CAPS lines
    const headingMatch = trimmed.match(/^#{1,6}\s+(.+)/) ||
      trimmed.match(/^(\d+\.?\s+[A-Z].{3,50})$/) ||
      (trimmed.length > 3 && trimmed.length < 60 && trimmed === trimmed.toUpperCase() ? [trimmed, trimmed] : null);

    if (headingMatch) {
      if (currentContent.length > 0) {
        sections.push({ heading: currentHeading, content: currentContent.join('\n').trim() });
      }
      currentHeading = headingMatch[1] || trimmed;
      currentContent = [];
    } else {
      currentContent.push(line);
    }
  }

  if (currentContent.length > 0) {
    sections.push({ heading: currentHeading, content: currentContent.join('\n').trim() });
  }

  return { sections, count: sections.length };
};

export const summarizeChunkDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'summarize_chunk',
    description: 'Summarize a chunk of text into key points. Useful for long document sections.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'The text to summarize' },
        focus: { type: 'string', description: 'Optional focus area for the summary' },
      },
      required: ['text'],
    },
  },
};

// The summarize handler needs LLM access — it will be created as a factory
export function createSummarizeChunkHandler(
  llmCall: (prompt: string) => Promise<string>,
): ToolHandler {
  return async (args) => {
    const text = args.text as string;
    const focus = args.focus as string | undefined;
    const truncated = text.slice(0, 3000);
    const prompt = focus
      ? `Summarize the following text, focusing on ${focus}:\n\n${truncated}`
      : `Summarize the following text into key points:\n\n${truncated}`;
    const summary = await llmCall(prompt);
    return { summary };
  };
}
