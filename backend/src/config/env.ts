import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface EnvConfig {
  PORT: number;
  ALLOWED_ORIGIN: string;
  TAVILY_API_KEY: string;
  OPENROUTER_API_KEY: string;
}

export function validateEnv(): EnvConfig {
  const PORT = parseInt(process.env.PORT || '5000', 10);
  const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';
  const TAVILY_API_KEY = process.env.TAVILY_API_KEY || '';
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

  if (!TAVILY_API_KEY || TAVILY_API_KEY === 'your_tavily_api_key_here') {
    console.warn('[ENV WARNING] TAVILY_API_KEY is not configured or using placeholder.');
  }

  if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
    console.warn('[ENV WARNING] OPENROUTER_API_KEY is not configured or using placeholder.');
  }

  return {
    PORT,
    ALLOWED_ORIGIN,
    TAVILY_API_KEY,
    OPENROUTER_API_KEY,
  };
}

export const env = validateEnv();
