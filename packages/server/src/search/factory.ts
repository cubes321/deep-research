import type { SearchProvider } from './provider.js';
import { BraveSearchProvider } from './brave.js';
import { TavilySearchProvider } from './tavily.js';
import { SearXNGProvider } from './searxng.js';
import { serverConfig } from '../config.js';

export function createSearchProvider(provider?: string): SearchProvider {
  const name = provider || serverConfig.searchProvider;

  switch (name) {
    case 'brave':
      return new BraveSearchProvider(serverConfig.braveApiKey);
    case 'tavily':
      return new TavilySearchProvider(serverConfig.tavilyApiKey);
    case 'searxng':
      return new SearXNGProvider(serverConfig.searxngUrl);
    default:
      throw new Error(`Unknown search provider: ${name}`);
  }
}
