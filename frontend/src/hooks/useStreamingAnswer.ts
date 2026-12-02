import { useState, useCallback, useRef } from 'react';
import { SearchResponse, SearchResult } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
const STREAM_TIMEOUT_MS = 40000;

export function useStreamingAnswer() {
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamedText, setStreamedText] = useState<string>('');
  const [sources, setSources] = useState<SearchResult[]>([]);
  const [relatedQuestions, setRelatedQuestions] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [activeProvider, setActiveProvider] = useState<string | undefined>(undefined);
  const [activeModel, setActiveModel] = useState<string | undefined>(undefined);
  const [warning, setWarning] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStreaming = useCallback(
    async (query: string, modelId?: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const timeoutId = setTimeout(() => {
        controller.abort(new Error('Search timed out. Please try again.'));
      }, STREAM_TIMEOUT_MS);

      setIsStreaming(true);
      setStreamedText('');
      setSources([]);
      setRelatedQuestions([]);
      setSearchResults([]);
      setActiveProvider(undefined);
      setActiveModel(undefined);
      setWarning(undefined);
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
          throw new Error(errData?.error?.message || `Search request failed (${response.status}).`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        // IMPORTANT: Keep currentEvent outside the read() loop so events split
        // across network chunks (e.g. `event: done` then `data: ...`) are preserved.
        let currentEvent = 'token';
        let receivedDone = false;
        let receivedError = false;

        const processLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed) {
            currentEvent = 'token';
            return;
          }
          if (trimmed.startsWith(':')) return;

          if (trimmed.startsWith('event: ')) {
            currentEvent = trimmed.substring(7).trim();
            return;
          }

          if (trimmed.startsWith('data: ')) {
            const rawData = trimmed.substring(6);
            try {
              const parsed = JSON.parse(rawData);
              if (currentEvent === 'token' && parsed.text) {
                setStreamedText((prev) => prev + parsed.text);
              } else if (currentEvent === 'reset') {
                setStreamedText('');
              } else if (currentEvent === 'error') {
                receivedError = true;
                setError(parsed.message || 'Search failed. Please try again.');
              } else if (currentEvent === 'done') {
                receivedDone = true;
                const finalData = parsed as SearchResponse;
                if (typeof finalData.answer === 'string') {
                  setStreamedText(finalData.answer);
                }
                setSources(finalData.sources || []);
                setRelatedQuestions(finalData.relatedQuestions || []);
                setSearchResults(finalData.searchResults || []);
                setActiveProvider(finalData.provider);
                setActiveModel(finalData.model);
                setWarning(finalData.warning);
              }
            } catch {
              // ignore partial/malformed JSON chunk
            }
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            processLine(line);
          }
        }

        if (buffer.trim()) {
          processLine(buffer);
        }

        if (!receivedDone && !receivedError) {
          setError('Search connection closed before completing. Please try again.');
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          if (controller.signal.reason instanceof Error) {
            setError(controller.signal.reason.message);
          }
        } else {
          setError(err?.message || 'An error occurred during search.');
        }
      } finally {
        clearTimeout(timeoutId);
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
    setActiveProvider(undefined);
    setActiveModel(undefined);
    setWarning(undefined);
    setError(null);
  }, []);

  return {
    isStreaming,
    streamedText,
    sources,
    relatedQuestions,
    searchResults,
    activeProvider,
    activeModel,
    warning,
    error,
    startStreaming,
    resetStream,
  };
}
