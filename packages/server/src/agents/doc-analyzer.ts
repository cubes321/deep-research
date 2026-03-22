import { BaseAgent } from './base-agent.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import { parseDocumentDefinition, parseDocumentHandler, extractSectionsDefinition, extractSectionsHandler, summarizeChunkDefinition, createSummarizeChunkHandler } from '../tools/doc-parse.js';
import { v4 as uuid } from 'uuid';
import type { Source } from '@deep-research/shared';
import type { ToolHandler } from './base-agent.js';

export function createDocAnalyzerAgent(
  llmClient: LMStudioClient,
  model: string,
  emitter: ResearchEmitter,
): BaseAgent {
  const toolHandlers = new Map<string, ToolHandler>();

  // Wrap parseDocumentHandler to emit sourceDiscovered
  toolHandlers.set('parse_document', async (args) => {
    const result = (await parseDocumentHandler(args)) as { file: string; content: string };
    const source: Source = {
      id: uuid(),
      type: 'document',
      title: result.file,
      location: args.file_path as string,
      snippet: result.content.slice(0, 200),
      discoveredBy: 'doc-analyzer',
      timestamp: new Date().toISOString(),
    };
    emitter.emitSourceDiscovered(source);
    return result;
  });

  toolHandlers.set('extract_sections', extractSectionsHandler);

  // Create summarize handler with LLM call capability
  const summarizeHandler = createSummarizeChunkHandler(async (prompt) => {
    const response = await llmClient.chatCompletion({
      model,
      messages: [
        { role: 'system', content: 'You are a helpful summarizer. Provide concise, accurate summaries.' },
        { role: 'user', content: prompt },
      ],
    });
    return response.choices[0]?.message.content || '';
  });
  toolHandlers.set('summarize_chunk', summarizeHandler);

  return new BaseAgent({
    name: 'doc-analyzer',
    systemPrompt: `You are a document analysis specialist. Your job is to analyze uploaded documents and extract key information.

Instructions:
1. Use parse_document to read the document content
2. Use extract_sections to identify the document structure
3. Use summarize_chunk for any long sections that need summarization
4. Provide a comprehensive analysis of the document's key findings

Focus on extracting facts, data, arguments, and conclusions that are relevant to the research task.
Return your findings as a structured summary.`,
    tools: [parseDocumentDefinition, extractSectionsDefinition, summarizeChunkDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
  });
}
