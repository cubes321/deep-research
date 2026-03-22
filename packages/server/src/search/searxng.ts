import type { SearchProvider, SearchResult } from './provider.js';

export class SearXNGProvider implements SearchProvider {
  constructor(private baseUrl: string) {}

  async search(query: string, maxResults: number): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      categories: 'general',
    });

    const response = await fetch(`${this.baseUrl}/search?${params}`);
    if (!response.ok) {
      throw new Error(`SearXNG error: ${response.status}`);
    }

    const data = (await response.json()) as {
      results: { title: string; url: string; content: string }[];
    };

    return data.results.slice(0, maxResults).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.content,
    }));
  }
}
