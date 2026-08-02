import { useState, useCallback, useRef } from 'react';
import { SearchResponse, SearchResult } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export function useStreamingAnswer() {
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamedText, setStreamedText] = useState<string>('');
  const [sources, setSources] = useState<SearchResult[]>([]);
  const [relatedQuestions, setRelatedQuestions] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStreaming = useCallback(
    async (query: string, modelId?: string) => {
      // Abort previous stream if active
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsStreaming(true);
      setStreamedText('');
      setSources([]);
      setRelatedQuestions([]);
      setSearchResults([]);
      setError(null);

      try {
        const response = await fetch(`${API_BASE_URL}/api/search`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query,
            model: modelId,
            stream: true,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData?.error?.message || 'Streaming failed to start.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          let currentEvent = 'token';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;

            if (trimmed.startsWith('event: ')) {
              currentEvent = trimmed.substring(7);
              continue;
            }

            if (trimmed.startsWith('data: ')) {
              const rawData = trimmed.substring(6);
              try {
                const parsed = JSON.parse(rawData);
                if (currentEvent === 'token' && parsed.text) {
                  setStreamedText((prev) => prev + parsed.text);
                } else if (currentEvent === 'done') {
                  const finalData = parsed as SearchResponse;
                  setSources(finalData.sources || []);
                  setRelatedQuestions(finalData.relatedQuestions || []);
                  setSearchResults(finalData.searchResults || []);
                }
              } catch {
                // ignore chunk parse errors
              }
            }
          }
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'An error occurred during streaming.');
        }
      } finally {
        setIsStreaming(false);
      }
    },
    []
  );

  const resetStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsStreaming(false);
    setStreamedText('');
    setSources([]);
    setRelatedQuestions([]);
    setSearchResults([]);
    setError(null);
  }, []);

  return {
    isStreaming,
    streamedText,
    sources,
    relatedQuestions,
    searchResults,
    error,
    startStreaming,
    resetStream,
  };
}
