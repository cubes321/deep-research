import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';
import type { ResearchEmitter } from '../websocket/emitter.js';
import type { Source } from '@deep-research/shared';

export const writeSectionDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'write_section',
    description: 'Write a section of the research report. The content will be streamed to the user in real-time. Call this multiple times to build the report section by section.',
    parameters: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'The markdown content for this report section' },
        is_final: { type: 'boolean', description: 'Whether this is the last section of the report' },
      },
      required: ['content'],
    },
  },
};

export function createWriteSectionHandler(emitter: ResearchEmitter): ToolHandler {
  return async (args) => {
    const content = args.content as string;
    const isFinal = (args.is_final as boolean) || false;
    emitter.emitReportChunk(content + '\n\n', isFinal);
    return { status: 'written', length: content.length };
  };
}

export const citeSourceDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'cite_source',
    description: 'Get a formatted citation for a source to include in the report.',
    parameters: {
      type: 'object',
      properties: {
        source_index: { type: 'number', description: 'The index of the source (1-based) from the gathered sources' },
        title: { type: 'string', description: 'Title of the source' },
        url: { type: 'string', description: 'URL or location of the source' },
      },
      required: ['source_index'],
    },
  },
};

export function createCiteSourceHandler(sources: Source[]): ToolHandler {
  return async (args) => {
    const index = (args.source_index as number) - 1;
    if (index >= 0 && index < sources.length) {
      const source = sources[index];
      return { citation: `[${index + 1}] ${source.title} - ${source.location}` };
    }
    // Fallback with provided info
    const title = args.title as string || 'Unknown';
    const url = args.url as string || '';
    return { citation: `[${args.source_index}] ${title} - ${url}` };
  };
}
