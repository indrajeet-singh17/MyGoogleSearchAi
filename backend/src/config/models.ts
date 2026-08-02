import { ModelOption } from '../types';

export const CURATED_MODELS: ModelOption[] = [
  {
    id: 'openai/gpt-4o-mini',
    label: 'GPT-4o mini',
    provider: 'OpenAI',
    streaming: true,
    description: 'Fast, highly accurate general reasoning and code synthesis',
  },
  {
    id: 'anthropic/claude-3-haiku',
    label: 'Claude 3 Haiku',
    provider: 'Anthropic',
    streaming: true,
    description: 'Ultra-fast concise response model from Anthropic',
  },
  {
    id: 'google/gemini-flash-1.5',
    label: 'Gemini 1.5 Flash',
    provider: 'Google',
    streaming: true,
    description: 'High speed, multimodal-trained model with strong summarization',
  },
  {
    id: 'deepseek/deepseek-chat',
    label: 'DeepSeek Chat',
    provider: 'DeepSeek',
    streaming: true,
    description: 'Outstanding technical, math, and code generation performance',
  },
  {
    id: 'qwen/qwen-2.5-72b-instruct',
    label: 'Qwen 2.5 72B',
    provider: 'Qwen',
    streaming: true,
    description: 'State-of-the-art open-weights model for reasoning & instruction following',
  },
  {
    id: 'meta-llama/llama-3.1-70b-instruct',
    label: 'Llama 3.1 70B',
    provider: 'Meta',
    streaming: true,
    description: 'Meta flagship open model with broad knowledge',
  },
];

export const DEFAULT_MODEL_ID = 'openai/gpt-4o-mini';

export function getModelById(modelId?: string): ModelOption {
  if (!modelId) {
    return CURATED_MODELS[0];
  }
  const found = CURATED_MODELS.find((m) => m.id === modelId);
  return found || CURATED_MODELS[0];
}
