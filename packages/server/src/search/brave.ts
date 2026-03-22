import type { SearchProvider, SearchResult } from './provider.js';

export class BraveSearchProvider implements SearchProvider {
  constructor(private apiKey: string) {}

  async search(query: string, maxResults: number): Promise<SearchResult[]> {
    if (!this.apiKey) {
      throw new Error('Brave Search API key is not configured');
    }

    const params = new URLSearchParams({
      q: query,
      count: String(maxResults),
    });

    const response = await fetch(`https://api.search.brave.com/res/v1/web/search?${params}`, {
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip',
        'X-Subscription-Token': this.apiKey,
      },
    });

    if (!response.ok) {
      throw new Error(`Brave Search error: ${response.status}`);
    }

    const data = (await response.json()) as {
      web?: { results?: { title: string; url: string; description: string }[] };
    };

    return (data.web?.results ?? []).slice(0, maxResults).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
    }));
  }
}
