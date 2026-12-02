export type ConcreteProviderName = 'groq' | 'gemini' | 'openrouter';

export interface AIRequestOptions {
  systemPrompt: string;
  userPrompt: string;
  model: string;
  timeoutMs: number;
  signal?: AbortSignal;
}

export interface AIStreamOptions extends AIRequestOptions {
  onToken: (token: string) => void;
}

export interface AIProviderResult {
  text: string;
  provider: ConcreteProviderName;
  model: string;
}

export interface AIOrchestratorResult extends AIProviderResult {
  fallbackUsed: boolean;
  attemptedProviders: string[];
}

export interface AIProvider {
  readonly name: ConcreteProviderName;
  isConfigured(): boolean;
  generateCompletion(options: AIRequestOptions): Promise<string>;
  streamCompletion(options: AIStreamOptions): Promise<string>;
}

export class ProviderError extends Error {
  readonly provider: ConcreteProviderName;
  readonly code: string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    provider: ConcreteProviderName,
    code: string,
    message: string,
    options?: { status?: number; retryable?: boolean }
  ) {
    super(message);
    this.name = 'ProviderError';
    this.provider = provider;
    this.code = code;
    this.status = options?.status;
    this.retryable = options?.retryable ?? false;
  }
}
