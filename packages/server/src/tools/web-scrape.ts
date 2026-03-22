import * as cheerio from 'cheerio';
import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';
import { withRetry } from '../utils/retry.js';
import { getCachedUrl, setCachedUrl } from '../cache/url-cache.js';

const MAX_CONTENT_LENGTH = 4000;

export const scrapeUrlDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'scrape_url',
    description: 'Fetch a web page and extract its main text content. Returns the cleaned text from the page.',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The URL to scrape' },
      },
      required: ['url'],
    },
  },
};

export const scrapeUrlHandler: ToolHandler = async (args) => {
  const url = args.url as string;

  // Check cache first
  const cached = getCachedUrl(url);
  if (cached) {
    return { url, title: cached.title, content: cached.content, length: cached.content.length, cached: true };
  }

  const html = await withRetry(
    async () => {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DeepResearchBot/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch ${url}: ${response.status}`);
      }

      return response.text();
    },
    {
      maxAttempts: 3,
      onRetry: (attempt, err) => {
        console.log(`Retry ${attempt}/3 for ${url}: ${err.message}`);
      },
    },
  );
  const $ = cheerio.load(html);

  // Remove non-content elements
  $('script, style, nav, footer, header, aside, .sidebar, .nav, .menu, .ad, .advertisement').remove();

  // Try to find main content
  const contentSelectors = ['article', 'main', '[role="main"]', '.content', '.post', '.entry'];
  let text = '';

  for (const selector of contentSelectors) {
    const el = $(selector);
    if (el.length) {
      text = el.text();
      break;
    }
  }

  if (!text) {
    text = $('body').text();
  }

  // Clean up whitespace
  text = text.replace(/\s+/g, ' ').trim();

  // Truncate
  if (text.length > MAX_CONTENT_LENGTH) {
    text = text.slice(0, MAX_CONTENT_LENGTH) + '... [truncated]';
  }

  const title = $('title').text().trim() || $('h1').first().text().trim() || url;

  // Cache the result
  setCachedUrl(url, title, text);

  return { url, title, content: text, length: text.length };
};
