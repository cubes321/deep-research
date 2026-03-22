import type { SearchProvider, SearchResult } from './provider.js';

export class TavilySearchProvider implements SearchProvider {
  constructor(private apiKey: string) {}

  async search(query: string, maxResults: number): Promise<SearchResult[]> {
    if (!this.apiKey) {
      throw new Error('Tavily API key is not configured');
    }

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: this.apiKey,
        query,
        max_results: maxResults,
        include_answer: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Tavily error: ${response.status}`);
    }

    const data = (await response.json()) as {
      results: { title: string; url: string; content: string }[];
    };

    return data.results.map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.content.slice(0, 300),
    }));
  }
}
