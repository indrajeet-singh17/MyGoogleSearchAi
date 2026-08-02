import { ModelOption, SearchResponse, SummarizeResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export async function fetchAvailableModels(): Promise<ModelOption[]> {
  const response = await fetch(`${API_BASE_URL}/api/models`);
  if (!response.ok) {
    throw new Error('Failed to load available AI models');
  }
  const data = (await response.json()) as { models: ModelOption[] };
  return data.models;
}

export async function performSearch(
  query: string,
  modelId?: string
): Promise<SearchResponse> {
  const response = await fetch(`${API_BASE_URL}/api/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, model: modelId, stream: false }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message =
      errorData?.error?.message || 'Search service encountered an unexpected error.';
    throw new Error(message);
  }

  return response.json();
}

export async function performSummarize(
  url: string,
  modelId?: string
): Promise<SummarizeResponse> {
  const response = await fetch(`${API_BASE_URL}/api/summarize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, model: modelId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message =
      errorData?.error?.message || 'Failed to summarize target URL.';
    throw new Error(message);
  }

  return response.json();
}
