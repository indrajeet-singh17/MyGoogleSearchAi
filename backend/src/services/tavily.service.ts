import { env, isValidKey } from '../config/env';
import { SearchResult } from '../types';
import { logger } from '../utils/logger';
import { TTLCache } from '../utils/cache';
import { fetchWithTimeout } from './ai/sseHelpers';

export interface TavilySearchOutcome {
  results: SearchResult[];
  ok: boolean;
  error?: string;
  cached?: boolean;
}

const tavilyCache = new TTLCache<SearchResult[]>(env.CACHE_TTL_MS, 100);

export class TavilyService {
  private static extractDomain(urlStr: string): string {
    try {
      const parsed = new URL(urlStr);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return 'web';
    }
  }

  static async searchWithStatus(query: string): Promise<TavilySearchOutcome> {
    const normalizedKey = query.trim().toLowerCase();
    const cached = tavilyCache.get(normalizedKey);
    if (cached) {
      logger.info(`Tavily cache hit for query: "${query}"`);
      return { results: cached, ok: true, cached: true };
    }

    const apiKey = env.TAVILY_API_KEY;
    if (!isValidKey(apiKey, ['tvly-demo-key'])) {
      logger.warn('TAVILY_API_KEY is not configured or invalid.');
      return {
        results: [],
        ok: false,
        error: 'Web search is unavailable because TAVILY_API_KEY is not configured.',
      };
    }

    const maxAttempts = 2;
    let lastError = 'Web search failed.';

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetchWithTimeout(
          'https://api.tavily.com/search',
          {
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
          },
          env.TAVILY_TIMEOUT_MS
        );

        if (!response.ok) {
          const errText = (await response.text().catch(() => '')).slice(0, 250);
          lastError = `Tavily search error (${response.status}): ${errText || response.statusText}`;
          logger.warn(`Tavily attempt ${attempt} failed: ${lastError}`);
          if (response.status >= 500 && attempt < maxAttempts) {
            continue;
          }
          return { results: [], ok: false, error: lastError };
        }

        const data = (await response.json()) as {
          results?: Array<{ title?: string; url?: string; content?: string; score?: number }>;
        };

        const mapped = (data.results || [])
          .filter((item) => item.url)
          .map((item) => ({
            title: item.title || 'Web Search Result',
            url: item.url as string,
            description: item.content || 'No snippet available.',
            domain: this.extractDomain(item.url || ''),
            score: item.score,
          }));

        if (mapped.length === 0) {
          return {
            results: [],
            ok: false,
            error: 'No web search results were returned for this query.',
          };
        }

        tavilyCache.set(normalizedKey, mapped);
        return { results: mapped, ok: true, cached: false };
      } catch (err: any) {
        lastError = err?.message || 'Network error contacting Tavily API';
        logger.error(`Tavily attempt ${attempt} exception:`, err);
        if (attempt < maxAttempts) {
          continue;
        }
      }
    }

    return { results: [], ok: false, error: lastError };
  }

  /**
   * Backward-compatible helper returning SearchResult[]
   */
  static async search(query: string): Promise<SearchResult[]> {
    const outcome = await this.searchWithStatus(query);
    return outcome.results;
  }
}
