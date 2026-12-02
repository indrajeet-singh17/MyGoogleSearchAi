import { env, isValidKey } from '../../config/env';
import {
  callOpenAICompatibleCompletion,
  streamOpenAICompatibleCompletion,
} from './sseHelpers';
import { AIProvider, AIRequestOptions, AIStreamOptions } from './types';

export class OpenRouterProvider implements AIProvider {
  readonly name = 'openrouter' as const;
  private readonly endpoint = 'https://openrouter.ai/api/v1/chat/completions';

  private getExtraHeaders(): Record<string, string> {
    return {
      'HTTP-Referer': env.ALLOWED_ORIGIN || 'https://mygoogle-searchai.vercel.app',
      'X-Title': 'Intelli-Search AI',
    };
  }

  isConfigured(): boolean {
    return isValidKey(env.OPENROUTER_API_KEY, ['sk-or-v1-demo-key']);
  }

  async generateCompletion(options: AIRequestOptions): Promise<string> {
    return callOpenAICompatibleCompletion(
      {
        provider: this.name,
        endpoint: this.endpoint,
        apiKey: env.OPENROUTER_API_KEY,
        extraHeaders: this.getExtraHeaders(),
      },
      options.model,
      options.systemPrompt,
      options.userPrompt,
      options.timeoutMs,
      options.signal
    );
  }

  async streamCompletion(options: AIStreamOptions): Promise<string> {
    return streamOpenAICompatibleCompletion(
      {
        provider: this.name,
        endpoint: this.endpoint,
        apiKey: env.OPENROUTER_API_KEY,
        extraHeaders: this.getExtraHeaders(),
      },
      options.model,
      options.systemPrompt,
      options.userPrompt,
      options.timeoutMs,
      options.onToken,
      options.signal
    );
  }
}
