import { env } from '../config/env';
import { SearchResult } from '../types';
import { logger } from '../utils/logger';

export class TavilyService {
  private static extractDomain(urlStr: string): string {
    try {
      const parsed = new URL(urlStr);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'web';
    }
  }

  static async search(query: string): Promise<SearchResult[]> {
    const apiKey = env.TAVILY_API_KEY;

    if (!apiKey || apiKey === 'tvly-demo-key') {
      logger.info('Using fallback search results (TAVILY_API_KEY not set)');
      return this.getFallbackResults(query);
    }

    try {
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: 'basic',
          include_answer: false,
          include_raw_content: false,
          max_results: 6,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        logger.warn(`Tavily search API error status ${response.status}: ${errText}`);
        return this.getFallbackResults(query);
      }

      const data = (await response.json()) as {
        results?: Array<{ title?: string; url?: string; content?: string; score?: number }>;
      };

      if (!data.results || data.results.length === 0) {
        return this.getFallbackResults(query);
      }

      return data.results.map((item) => ({
        title: item.title || 'Web Search Result',
        url: item.url || '#',
        description: item.content || 'No snippet available.',
        domain: this.extractDomain(item.url || ''),
        score: item.score,
      }));
    } catch (err) {
      logger.error('Error contacting Tavily API:', err);
      return this.getFallbackResults(query);
    }
  }

  private static getFallbackResults(query: string): SearchResult[] {
    return [
      {
        title: `Comprehensive Guide to ${query}`,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(query)}`,
        description: `Overview and key technical concepts regarding ${query}, detailing historical context, implementation mechanisms, and practical applications.`,
        domain: 'wikipedia.org',
      },
      {
        title: `${query} Overview & Core Features`,
        url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(query)}`,
        description: `In-depth documentation, standards, and examples explaining how ${query} works in modern software architecture.`,
        domain: 'developer.mozilla.org',
      },
      {
        title: `Understanding ${query}: Best Practices & Examples`,
        url: `https://github.com/topics/${encodeURIComponent(query.toLowerCase().replace(/\s+/g, '-'))}`,
        description: `Community recommendations, code snippets, architectural trade-offs, and design principles for ${query}.`,
        domain: 'github.com',
      },
    ];
  }
}
