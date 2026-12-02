import { env, isValidKey } from '../../config/env';
import { createTimeoutScope, fetchWithTimeout, isRetryableHttpStatus } from './sseHelpers';
import { AIProvider, AIRequestOptions, AIStreamOptions, ProviderError } from './types';

interface GeminiResponseChunk {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini' as const;
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

  isConfigured(): boolean {
    return isValidKey(env.GEMINI_API_KEY);
  }

  private buildBody(systemPrompt: string, userPrompt: string) {
    return JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1800,
      },
    });
  }

  private extractText(data: GeminiResponseChunk): string {
    const parts = data.candidates?.[0]?.content?.parts;
    if (!parts || parts.length === 0) return '';
    return parts.map((p) => p.text || '').join('');
  }

  async generateCompletion(options: AIRequestOptions): Promise<string> {
    const url = `${this.baseUrl}/${encodeURIComponent(options.model)}:generateContent`;
    let response: Response;
    try {
      response = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY,
          },
          body: this.buildBody(options.systemPrompt, options.userPrompt),
        },
        options.timeoutMs,
        options.signal
      );
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
      throw new ProviderError(
        this.name,
        isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        `gemini request failed: ${err?.message || 'Network error'}`,
        { retryable: true }
      );
    }

    if (!response.ok) {
      const errorBody = (await response.text().catch(() => '')).slice(0, 300);
      throw new ProviderError(
        this.name,
        `HTTP_${response.status}`,
        `gemini API error (${response.status}): ${errorBody || response.statusText}`,
        { status: response.status, retryable: isRetryableHttpStatus(response.status) }
      );
    }

    const data = (await response.json()) as GeminiResponseChunk;
    if (data.error) {
      throw new ProviderError(
        this.name,
        'API_ERROR',
        `gemini returned error: ${data.error.message || 'Unknown error'}`,
        { retryable: true }
      );
    }

    const text = this.extractText(data).trim();
    if (!text) {
      throw new ProviderError(
        this.name,
        'EMPTY_RESPONSE',
        'gemini returned an empty completion.',
        { retryable: true }
      );
    }

    return text;
  }

  async streamCompletion(options: AIStreamOptions): Promise<string> {
    const url = `${this.baseUrl}/${encodeURIComponent(options.model)}:streamGenerateContent?alt=sse`;
    const { signal: streamSignal, cleanup } = createTimeoutScope(options.timeoutMs, options.signal);

    try {
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY,
          },
          body: this.buildBody(options.systemPrompt, options.userPrompt),
          signal: streamSignal,
        });
      } catch (err: any) {
        const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
        throw new ProviderError(
          this.name,
          isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
          `gemini stream request failed: ${err?.message || 'Network error'}`,
          { retryable: true }
        );
      }

      if (!response.ok || !response.body) {
        const errorBody = (await response.text().catch(() => '')).slice(0, 300);
        throw new ProviderError(
          this.name,
          `HTTP_${response.status}`,
          `gemini stream error (${response.status}): ${errorBody || response.statusText}`,
          { status: response.status, retryable: isRetryableHttpStatus(response.status) }
        );
      }

      const reader = (response.body as unknown as ReadableStream<Uint8Array>).getReader();
      const decoder = new TextDecoder('utf-8');
      let fullAccumulated = '';
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith(':')) continue;

            if (trimmed.startsWith('data: ')) {
              const rawJson = trimmed.slice(6);
              if (rawJson === '[DONE]') continue;

              let parsed: GeminiResponseChunk;
              try {
                parsed = JSON.parse(rawJson);
              } catch {
                continue;
              }

              if (parsed.error) {
                throw new ProviderError(
                  this.name,
                  'STREAM_API_ERROR',
                  `gemini stream error: ${parsed.error.message || 'Unknown error'}`,
                  { retryable: true }
                );
              }

              const chunkText = this.extractText(parsed);
              if (chunkText) {
                fullAccumulated += chunkText;
                options.onToken(chunkText);
              }
            }
          }
        }
      } catch (err: any) {
        if (err instanceof ProviderError) throw err;
        const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
        throw new ProviderError(
          this.name,
          isAbort ? 'TIMEOUT' : 'STREAM_READ_ERROR',
          `gemini stream interrupted: ${err?.message || 'Read error'}`,
          { retryable: true }
        );
      } finally {
        reader.releaseLock();
      }

      if (!fullAccumulated.trim()) {
        throw new ProviderError(
          this.name,
          'EMPTY_RESPONSE',
          'gemini stream ended without generating any text.',
          { retryable: true }
        );
      }

      return fullAccumulated;
    } finally {
      cleanup();
    }
  }
}
