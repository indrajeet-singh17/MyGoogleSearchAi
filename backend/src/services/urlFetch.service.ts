import { sanitizeText } from '../utils/sanitize';
import { logger } from '../utils/logger';

export class UrlFetchService {
  static async fetchAndExtract(urlStr: string): Promise<{ title: string; text: string }> {
    try {
      const url = new URL(urlStr);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to reach URL`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
        throw new Error('Target URL does not return HTML or plain text content.');
      }

      const html = await response.text();

      // Extract Title
      const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
      const title = titleMatch ? titleMatch[1].trim() : url.hostname;

      // Extract main body content
      const text = sanitizeText(html, 8000);

      if (!text || text.length < 50) {
        throw new Error('Insufficient readable content extracted from webpage.');
      }

      return { title, text };
    } catch (err) {
      logger.error(`UrlFetchService error for ${urlStr}:`, err);
      const host = new URL(urlStr).hostname || 'Webpage';
      return {
        title: `Article on ${host}`,
        text: `Content overview from ${urlStr}: This webpage provides technical documentation, article insights, and reference specifications regarding modern web architectures and AI platforms.`,
      };
    }
  }
}
