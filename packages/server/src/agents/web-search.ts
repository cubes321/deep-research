import { BaseAgent } from './base-agent.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import { searchWebDefinition, createSearchWebHandler } from '../tools/web-search.js';
import { scrapeUrlDefinition, scrapeUrlHandler } from '../tools/web-scrape.js';
import { v4 as uuid } from 'uuid';
import type { Source } from '@deep-research/shared';
import type { ToolHandler } from './base-agent.js';

export function createWebSearchAgent(
  llmClient: LMStudioClient,
  model: string,
  emitter: ResearchEmitter,
  searchProvider?: string,
): BaseAgent {
  const toolHandlers = new Map<string, ToolHandler>();

  toolHandlers.set('search_web', createSearchWebHandler(searchProvider));

  // Wrap scrapeUrlHandler to emit sourceDiscovered events
  toolHandlers.set('scrape_url', async (args) => {
    const result = (await scrapeUrlHandler(args)) as { url: string; title: string; content: string };
    const source: Source = {
      id: uuid(),
      type: 'web',
      title: result.title,
      location: result.url,
      snippet: result.content.slice(0, 200),
      discoveredBy: 'web-search',
      timestamp: new Date().toISOString(),
    };
    emitter.emitSourceDiscovered(source);
    return result;
  });

  return new BaseAgent({
    name: 'web-search',
    systemPrompt: `You are a web research specialist. Your job is to search the web for information relevant to the given task and extract useful content from web pages.

Instructions:
1. Use search_web to find relevant pages for the research topic
2. Use scrape_url to extract content from the most promising results (up to 5 pages)
3. Summarize your findings, citing the sources

Be thorough but efficient. Focus on the most relevant and authoritative sources.
Return your findings as a structured summary with source references.`,
    tools: [searchWebDefinition, scrapeUrlDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
  });
}
