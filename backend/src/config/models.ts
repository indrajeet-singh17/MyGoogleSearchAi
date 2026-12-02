import { ModelOption } from '../types';

export const CURATED_MODELS: ModelOption[] = [
  {
    id: 'auto',
    label: 'Auto (Smart Fallback)',
    provider: 'Groq → Gemini → OpenRouter',
    aiProvider: 'auto',
    streaming: true,
    description: 'Automatically uses Groq primary, Gemini secondary, and OpenRouter backup',
  },
  {
    id: 'openai/gpt-oss-120b',
    label: 'GPT-OSS 120B',
    provider: 'Groq',
    aiProvider: 'groq',
    streaming: true,
    description: 'High-accuracy 120B reasoning and synthesis on Groq',
  },
  {
    id: 'qwen/qwen3.8-27b',
    label: 'Qwen 3.8 27B',
    provider: 'Groq',
    aiProvider: 'groq',
    streaming: true,
    description: 'Ultra-fast general and coding model on Groq',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    provider: 'Google Gemini',
    aiProvider: 'gemini',
    streaming: true,
    description: 'Fast, reliable Google Gemini free-tier model for synthesis',
  },
  {
    id: 'gemini-flash-lite-latest',
    label: 'Gemini Flash-Lite Latest',
    provider: 'Google Gemini',
    aiProvider: 'gemini',
    streaming: true,
    description: 'Latest Google Gemini Flash-Lite free-tier alias',
  },
  {
    id: 'nvidia/nemotron-3.5-lightning:free',
    label: 'Nemotron 3.5 Lightning (Free)',
    provider: 'OpenRouter',
    aiProvider: 'openrouter',
    streaming: true,
    description: 'Fast NVIDIA Nemotron free model via OpenRouter',
  },
  {
    id: 'openrouter/free',
    label: 'OpenRouter Free Router',
    provider: 'OpenRouter',
    aiProvider: 'openrouter',
    streaming: true,
    description: 'Automatically routes to available free models on OpenRouter',
  },
];

export const DEFAULT_MODEL_ID = 'auto';

export const PROVIDER_DEFAULT_MODELS: Record<'groq' | 'gemini' | 'openrouter', string[]> = {
  groq: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'],
  gemini: ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest'],
  openrouter: ['nvidia/nemotron-3.5-lightning:free', 'openrouter/free', 'google/gemma-4-31b-it:free'],
};

export function getModelById(modelId?: string): ModelOption {
  if (!modelId) {
    return CURATED_MODELS[0];
  }
  const found = CURATED_MODELS.find((m) => m.id === modelId);
  return found || CURATED_MODELS[0];
}
