import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface EnvConfig {
  PORT: number;
  ALLOWED_ORIGIN: string;
  TAVILY_API_KEY: string;
  GROQ_API_KEY: string;
  GEMINI_API_KEY: string;
  OPENROUTER_API_KEY: string;
  TAVILY_TIMEOUT_MS: number;
  AI_REQUEST_TIMEOUT_MS: number;
  SEARCH_DEADLINE_MS: number;
  CACHE_TTL_MS: number;
}

function isPlaceholderOrEmpty(value: string | undefined, placeholders: string[]): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return placeholders.some((p) => trimmed === p || trimmed.startsWith('your_'));
}

export function isValidKey(value: string, placeholders: string[] = []): boolean {
  return !isPlaceholderOrEmpty(value, placeholders);
}

export function validateEnv(): EnvConfig {
  const PORT = parseInt(process.env.PORT || '5000', 10);
  const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
  const TAVILY_API_KEY = (process.env.TAVILY_API_KEY || '').trim();
  const GROQ_API_KEY = (process.env.GROQ_API_KEY || '').trim();
  const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const OPENROUTER_API_KEY = (process.env.OPENROUTER_API_KEY || '').trim();

  const TAVILY_TIMEOUT_MS = parseInt(process.env.TAVILY_TIMEOUT_MS || '8000', 10);
  const AI_REQUEST_TIMEOUT_MS = parseInt(process.env.AI_REQUEST_TIMEOUT_MS || '15000', 10);
  const SEARCH_DEADLINE_MS = parseInt(process.env.SEARCH_DEADLINE_MS || '30000', 10);
  const CACHE_TTL_MS = parseInt(process.env.CACHE_TTL_MS || '300000', 10);

  if (isPlaceholderOrEmpty(TAVILY_API_KEY, ['tvly-demo-key'])) {
    console.warn('[ENV WARNING] TAVILY_API_KEY is not configured or using placeholder.');
  }
  if (isPlaceholderOrEmpty(GROQ_API_KEY, [])) {
    console.warn('[ENV WARNING] GROQ_API_KEY is not configured. Groq primary provider will be skipped.');
  }
  if (isPlaceholderOrEmpty(GEMINI_API_KEY, [])) {
    console.warn('[ENV WARNING] GEMINI_API_KEY is not configured. Gemini secondary provider will be skipped.');
  }
  if (isPlaceholderOrEmpty(OPENROUTER_API_KEY, ['sk-or-v1-demo-key'])) {
    console.warn('[ENV WARNING] OPENROUTER_API_KEY is not configured. OpenRouter backup provider will be skipped.');
  }

  return {
    PORT,
    ALLOWED_ORIGIN,
    TAVILY_API_KEY,
    GROQ_API_KEY,
    GEMINI_API_KEY,
    OPENROUTER_API_KEY,
    TAVILY_TIMEOUT_MS,
    AI_REQUEST_TIMEOUT_MS,
    SEARCH_DEADLINE_MS,
    CACHE_TTL_MS,
  };
}

export const env = validateEnv();
