import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';
import { createSearchProvider } from '../search/factory.js';
import { withRetry } from '../utils/retry.js';

export const searchWebDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'search_web',
    description: 'Search the web for information on a given query. Returns a list of relevant results with titles, URLs, and snippets.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'The search query' },
        max_results: { type: 'number', description: 'Maximum number of results to return (default: 10)' },
      },
      required: ['query'],
    },
  },
};

export function createSearchWebHandler(searchProvider?: string): ToolHandler {
  return async (args) => {
    const query = args.query as string;
    const maxResults = (args.max_results as number) || 10;
    const provider = createSearchProvider(searchProvider);
    const results = await withRetry(
      () => provider.search(query, maxResults),
      {
        maxAttempts: 3,
        onRetry: (attempt, err) => {
          console.log(`Retry ${attempt}/3 for search "${query}": ${err.message}`);
        },
      },
    );
    return { results, count: results.length };
  };
}
