import { env } from '../../config/env';
import { getModelById, PROVIDER_DEFAULT_MODELS } from '../../config/models';
import { logger } from '../../utils/logger';
import { GroqProvider } from './groq.provider';
import { GeminiProvider } from './gemini.provider';
import { OpenRouterProvider } from './openrouter.provider';
import {
  AIOrchestratorResult,
  AIProvider,
  ConcreteProviderName,
  ProviderError,
} from './types';

interface CandidateAttempt {
  provider: AIProvider;
  model: string;
}

const DEFAULT_PRIORITY: ConcreteProviderName[] = ['groq', 'gemini', 'openrouter'];

export class AIOrchestratorService {
  private readonly providers: Record<ConcreteProviderName, AIProvider>;

  constructor(customProviders?: Partial<Record<ConcreteProviderName, AIProvider>>) {
    this.providers = {
      groq: customProviders?.groq || new GroqProvider(),
      gemini: customProviders?.gemini || new GeminiProvider(),
      openrouter: customProviders?.openrouter || new OpenRouterProvider(),
    };
  }

  /**
   * Builds an ordered, bounded list of (provider, model) candidates.
   * Priority is always Groq -> Gemini -> OpenRouter, unless the user explicitly
   * selected a specific provider/model, in which case that selection is tried first
   * followed by the remaining providers in priority order.
   */
  buildExecutionPlan(requestedModelId?: string): CandidateAttempt[] {
    const selected = getModelById(requestedModelId);
    const plan: CandidateAttempt[] = [];
    const seen = new Set<string>();

    const addCandidate = (providerName: ConcreteProviderName, model: string) => {
      const provider = this.providers[providerName];
      if (!provider || !provider.isConfigured()) {
        return;
      }
      const key = `${providerName}:${model}`;
      if (seen.has(key)) return;
      seen.add(key);
      plan.push({ provider, model });
    };

    if (selected.aiProvider !== 'auto') {
      addCandidate(selected.aiProvider, selected.id);
    }

    for (const providerName of DEFAULT_PRIORITY) {
      const models = PROVIDER_DEFAULT_MODELS[providerName];
      const limit = providerName === 'openrouter' ? 3 : 2;
      for (const model of models.slice(0, limit)) {
        addCandidate(providerName, model);
      }
    }

    return plan;
  }

  async generateCompletion(
    systemPrompt: string,
    userPrompt: string,
    requestedModelId?: string,
    deadlineMs: number = env.SEARCH_DEADLINE_MS
  ): Promise<AIOrchestratorResult> {
    const plan = this.buildExecutionPlan(requestedModelId);
    if (plan.length === 0) {
      throw new ProviderError(
        'openrouter',
        'NO_PROVIDERS_CONFIGURED',
        'No AI providers are configured. Please set GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY.',
        { retryable: false }
      );
    }

    const startTime = Date.now();
    const attemptedProviders: string[] = [];
    const failedProviders = new Set<ConcreteProviderName>();
    let lastError: Error | null = null;

    for (let i = 0; i < plan.length; i++) {
      const { provider, model } = plan[i];
      if (failedProviders.has(provider.name)) {
        continue;
      }
      const elapsed = Date.now() - startTime;
      const remaining = deadlineMs - elapsed;

      if (remaining <= 1000) {
        logger.warn(`AI search deadline (${deadlineMs}ms) reached before trying ${provider.name}:${model}`);
        break;
      }

      const timeoutMs = Math.min(env.AI_REQUEST_TIMEOUT_MS, remaining);
      attemptedProviders.push(`${provider.name}:${model}`);

      try {
        logger.info(`AI attempt [${i + 1}/${plan.length}]: ${provider.name} (${model}), timeout=${timeoutMs}ms`);
        const text = await provider.generateCompletion({
          systemPrompt,
          userPrompt,
          model,
          timeoutMs,
        });

        return {
          text,
          provider: provider.name,
          model,
          fallbackUsed: i > 0,
          attemptedProviders,
        };
      } catch (err: any) {
        lastError = err;
        logger.warn(`AI provider failed (${provider.name}:${model}): ${err?.message || err}`);
        if (
          err instanceof ProviderError &&
          (err.status === 401 || err.status === 403 || (err.status === 429 && provider.name !== 'openrouter'))
        ) {
          failedProviders.add(provider.name);
        }
      }
    }

    throw (
      lastError ||
      new ProviderError(
        'openrouter',
        'ALL_PROVIDERS_FAILED',
        'All configured AI providers failed to generate a response.',
        { retryable: true }
      )
    );
  }

  async streamCompletion(
    systemPrompt: string,
    userPrompt: string,
    requestedModelId: string | undefined,
    callbacks: {
      onToken: (token: string) => void;
      onReset: () => void;
    },
    deadlineMs: number = env.SEARCH_DEADLINE_MS
  ): Promise<AIOrchestratorResult> {
    const plan = this.buildExecutionPlan(requestedModelId);
    if (plan.length === 0) {
      throw new ProviderError(
        'openrouter',
        'NO_PROVIDERS_CONFIGURED',
        'No AI providers are configured. Please set GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY.',
        { retryable: false }
      );
    }

    const startTime = Date.now();
    const attemptedProviders: string[] = [];
    const failedProviders = new Set<ConcreteProviderName>();
    let lastError: Error | null = null;

    for (let i = 0; i < plan.length; i++) {
      const { provider, model } = plan[i];
      if (failedProviders.has(provider.name)) {
        continue;
      }
      const elapsed = Date.now() - startTime;
      const remaining = deadlineMs - elapsed;

      if (remaining <= 1000) {
        logger.warn(`AI stream deadline (${deadlineMs}ms) reached before trying ${provider.name}:${model}`);
        break;
      }

      const timeoutMs = Math.min(env.AI_REQUEST_TIMEOUT_MS, remaining);
      attemptedProviders.push(`${provider.name}:${model}`);

      let emittedAnyToken = false;

      try {
        logger.info(`AI stream attempt [${i + 1}/${plan.length}]: ${provider.name} (${model}), timeout=${timeoutMs}ms`);
        const text = await provider.streamCompletion({
          systemPrompt,
          userPrompt,
          model,
          timeoutMs,
          onToken: (token) => {
            emittedAnyToken = true;
            callbacks.onToken(token);
          },
        });

        return {
          text,
          provider: provider.name,
          model,
          fallbackUsed: i > 0,
          attemptedProviders,
        };
      } catch (err: any) {
        lastError = err;
        logger.warn(`AI stream provider failed (${provider.name}:${model}): ${err?.message || err}`);
        if (
          err instanceof ProviderError &&
          (err.status === 401 || err.status === 403 || (err.status === 429 && provider.name !== 'openrouter'))
        ) {
          failedProviders.add(provider.name);
        }
        // If this provider already streamed partial tokens before failing,
        // tell the client to clear them so answers from two providers never mix.
        if (emittedAnyToken) {
          callbacks.onReset();
        }
      }
    }

    throw (
      lastError ||
      new ProviderError(
        'openrouter',
        'ALL_PROVIDERS_FAILED',
        'All configured AI providers failed to stream a response.',
        { retryable: true }
      )
    );
  }
}

export const aiOrchestrator = new AIOrchestratorService();
