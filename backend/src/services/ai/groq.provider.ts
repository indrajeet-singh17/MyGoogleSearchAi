import { env, isValidKey } from '../../config/env';
import {
  callOpenAICompatibleCompletion,
  streamOpenAICompatibleCompletion,
} from './sseHelpers';
import { AIProvider, AIRequestOptions, AIStreamOptions } from './types';

export class GroqProvider implements AIProvider {
  readonly name = 'groq' as const;
  private readonly endpoint = 'https://api.groq.com/openai/v1/chat/completions';

  isConfigured(): boolean {
    return isValidKey(env.GROQ_API_KEY);
  }

  async generateCompletion(options: AIRequestOptions): Promise<string> {
    return callOpenAICompatibleCompletion(
      {
        provider: this.name,
        endpoint: this.endpoint,
        apiKey: env.GROQ_API_KEY,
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
        apiKey: env.GROQ_API_KEY,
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
