import { BaseAgent } from './base-agent.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import {
  readFilesDefinition, readFilesHandler,
  listDirectoryDefinition, listDirectoryHandler,
  analyzeStructureDefinition, analyzeStructureHandler,
} from '../tools/code-read.js';
import { v4 as uuid } from 'uuid';
import type { Source } from '@deep-research/shared';
import type { ToolHandler } from './base-agent.js';

export function createCodeAnalyzerAgent(
  llmClient: LMStudioClient,
  model: string,
  emitter: ResearchEmitter,
): BaseAgent {
  const toolHandlers = new Map<string, ToolHandler>();

  // Wrap readFilesHandler to emit sourceDiscovered
  toolHandlers.set('read_files', async (args) => {
    const result = (await readFilesHandler(args)) as { files: { path: string; content: string; error?: string }[] };
    for (const file of result.files) {
      if (!file.error) {
        const source: Source = {
          id: uuid(),
          type: 'code',
          title: file.path.split(/[\\/]/).pop() || file.path,
          location: file.path,
          snippet: file.content.slice(0, 200),
          discoveredBy: 'code-analyzer',
          timestamp: new Date().toISOString(),
        };
        emitter.emitSourceDiscovered(source);
      }
    }
    return result;
  });

  toolHandlers.set('list_directory', listDirectoryHandler);
  toolHandlers.set('analyze_structure', analyzeStructureHandler);

  return new BaseAgent({
    name: 'code-analyzer',
    systemPrompt: `You are a code analysis specialist. Your job is to read and analyze source code to answer technical questions.

Instructions:
1. Use analyze_structure to understand the codebase layout
2. Use list_directory to explore specific directories
3. Use read_files to examine relevant source files
4. Provide technical analysis of the code, including architecture, patterns, and key components

Focus on understanding how the code works, its structure, and any relevant technical details.
Return your findings as a structured technical analysis.`,
    tools: [readFilesDefinition, listDirectoryDefinition, analyzeStructureDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
  });
}
