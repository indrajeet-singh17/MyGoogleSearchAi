import { sanitizeText } from '../utils/sanitize';
import { logger } from '../utils/logger';

export class UrlFetchError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(message: string, statusCode = 422, code = 'URL_FETCH_FAILED', retryable = true) {
    super(message);
    this.name = 'UrlFetchError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryable = retryable;
  }
}

export class UrlFetchService {
  static async fetchAndExtract(urlStr: string): Promise<{ title: string; text: string }> {
    let url: URL;
    try {
      url = new URL(urlStr);
    } catch {
      throw new UrlFetchError('Please enter a valid URL starting with http:// or https://.', 400, 'INVALID_URL', false);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,text/plain,application/xhtml+xml',
        },
      });

      if (!response.ok) {
        throw new UrlFetchError(
          `Could not fetch the target webpage (HTTP ${response.status}). The site may block automated requests.`,
          502,
          'UPSTREAM_HTTP_ERROR',
          true
        );
      }

      const contentType = response.headers.get('content-type') || '';
      if (
        !contentType.includes('text/html') &&
        !contentType.includes('text/plain') &&
        !contentType.includes('application/xhtml+xml')
      ) {
        throw new UrlFetchError(
          'Target URL does not return HTML or plain text content.',
          400,
          'UNSUPPORTED_CONTENT_TYPE',
          false
        );
      }

      const html = await response.text();
      const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
      const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : url.hostname;

      const text = sanitizeText(html, 8000);

      if (!text || text.length < 50) {
        throw new UrlFetchError(
          'Insufficient readable text could be extracted from this webpage (it may require JavaScript rendering).',
          422,
          'INSUFFICIENT_CONTENT',
          false
        );
      }

      return { title, text };
    } catch (err: any) {
      if (err instanceof UrlFetchError) {
        throw err;
      }
      logger.error(`UrlFetchService error for ${urlStr}:`, err);
      const isTimeout = err?.name === 'AbortError';
      throw new UrlFetchError(
        isTimeout
          ? 'Timed out while fetching the target webpage.'
          : `Failed to reach target URL: ${err?.message || 'Network error'}`,
        504,
        isTimeout ? 'URL_FETCH_TIMEOUT' : 'URL_FETCH_FAILED',
        true
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
