import { ConcreteProviderName, ProviderError } from './types';

export function isRetryableHttpStatus(status: number): boolean {
  return status === 429 || status === 408 || status >= 500;
}

export function createTimeoutScope(timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);

  const onExternalAbort = () =>
    controller.abort(externalSignal?.reason || new Error('Request aborted'));
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timeoutId);
      throw externalSignal.reason || new Error('Request aborted');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const cleanup = () => {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  };

  return { signal: controller.signal, cleanup };
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const { signal, cleanup } = createTimeoutScope(timeoutMs, externalSignal);
  try {
    return await fetch(url, {
      ...init,
      signal,
    });
  } finally {
    cleanup();
  }
}

export interface OpenAICompatibleConfig {
  provider: ConcreteProviderName;
  endpoint: string;
  apiKey: string;
  extraHeaders?: Record<string, string>;
}

export async function callOpenAICompatibleCompletion(
  config: OpenAICompatibleConfig,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<string> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      config.endpoint,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          ...(config.extraHeaders || {}),
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 1800,
        }),
      },
      timeoutMs,
      signal
    );
  } catch (err: any) {
    const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
    throw new ProviderError(
      config.provider,
      isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      `${config.provider} request failed: ${err?.message || 'Network error'}`,
      { retryable: true }
    );
  }

  if (!response.ok) {
    const errorBody = (await response.text().catch(() => '')).slice(0, 300);
    throw new ProviderError(
      config.provider,
      `HTTP_${response.status}`,
      `${config.provider} API error (${response.status}): ${errorBody || response.statusText}`,
      { status: response.status, retryable: isRetryableHttpStatus(response.status) }
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string; code?: number };
  };

  if (data.error) {
    throw new ProviderError(
      config.provider,
      'API_ERROR',
      `${config.provider} returned error: ${data.error.message || 'Unknown error'}`,
      { retryable: true }
    );
  }

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new ProviderError(
      config.provider,
      'EMPTY_RESPONSE',
      `${config.provider} returned an empty completion.`,
      { retryable: true }
    );
  }

  return content;
}

export async function streamOpenAICompatibleCompletion(
  config: OpenAICompatibleConfig,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<string> {
  const { signal: streamSignal, cleanup } = createTimeoutScope(timeoutMs, signal);

  try {
    let response: Response;
    try {
      response = await fetch(config.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          ...(config.extraHeaders || {}),
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.3,
          max_tokens: 1800,
          stream: true,
        }),
        signal: streamSignal,
      });
    } catch (err: any) {
      const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
      throw new ProviderError(
        config.provider,
        isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        `${config.provider} stream request failed: ${err?.message || 'Network error'}`,
        { retryable: true }
      );
    }

    if (!response.ok || !response.body) {
      const errorBody = (await response.text().catch(() => '')).slice(0, 300);
      throw new ProviderError(
        config.provider,
        `HTTP_${response.status}`,
        `${config.provider} stream error (${response.status}): ${errorBody || response.statusText}`,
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
          if (trimmed === 'data: [DONE]') {
            if (!fullAccumulated.trim()) {
              throw new ProviderError(
                config.provider,
                'EMPTY_RESPONSE',
                `${config.provider} stream finished with empty content.`,
                { retryable: true }
              );
            }
            return fullAccumulated;
          }

          if (trimmed.startsWith('data: ')) {
            const rawJson = trimmed.slice(6);
            let parsed: {
              choices?: Array<{ delta?: { content?: string }; finish_reason?: string | null }>;
              error?: { message?: string; code?: number };
            };
            try {
              parsed = JSON.parse(rawJson);
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new ProviderError(
                config.provider,
                'STREAM_API_ERROR',
                `${config.provider} stream error: ${parsed.error.message || 'Unknown error'}`,
                { retryable: true }
              );
            }

            const token = parsed.choices?.[0]?.delta?.content;
            if (token) {
              fullAccumulated += token;
              onToken(token);
            }
          }
        }
      }
    } catch (err: any) {
      if (err instanceof ProviderError) throw err;
      const isAbort = err?.name === 'AbortError' || String(err?.message).includes('timed out');
      throw new ProviderError(
        config.provider,
        isAbort ? 'TIMEOUT' : 'STREAM_READ_ERROR',
        `${config.provider} stream interrupted: ${err?.message || 'Read error'}`,
        { retryable: true }
      );
    } finally {
      reader.releaseLock();
    }

    if (!fullAccumulated.trim()) {
      throw new ProviderError(
        config.provider,
        'EMPTY_RESPONSE',
        `${config.provider} stream ended without generating any text.`,
        { retryable: true }
      );
    }

    return fullAccumulated;
  } finally {
    cleanup();
  }
}
