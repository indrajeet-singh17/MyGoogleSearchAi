export interface SearchResult {
  title: string;
  url: string;
  description: string;
  domain: string;
  score?: number;
}

export interface SearchResponse {
  answer: string;
  sources: SearchResult[];
  relatedQuestions: string[];
  searchResults: SearchResult[];
}

export interface ModelOption {
  id: string;
  label: string;
  provider: string;
  streaming: boolean;
  description?: string;
}

export interface SummarizeRequest {
  url: string;
  model?: string;
}

export interface SummarizeResponse {
  summary: string;
  keyTakeaways: string[];
  importantPoints: string[];
  sourceUrl: string;
  sourceTitle: string;
}

export interface ApiError {
  code: string;
  message: string;
  retryable: boolean;
}

export interface ApiErrorResponse {
  error: ApiError;
}
