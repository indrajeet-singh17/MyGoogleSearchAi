import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAvailableModels, performSearch } from '../lib/apiClient';
import { useStreamingAnswer } from './useStreamingAnswer';
import { ModelOption, SearchResponse } from '../types';

export function useSearch() {
  const [query, setQuery] = useState<string>('');
  const [selectedModelId, setSelectedModelId] = useState<string>(() => {
    return localStorage.getItem('moogle_selected_model') || 'openai/gpt-4o-mini';
  });

  const [nonStreamData, setNonStreamData] = useState<SearchResponse | null>(null);
  const [isNonStreamLoading, setIsNonStreamLoading] = useState<boolean>(false);
  const [nonStreamError, setNonStreamError] = useState<string | null>(null);

  // Load model registry
  const { data: models = [], isLoading: isLoadingModels } = useQuery<ModelOption[]>({
    queryKey: ['models'],
    queryFn: fetchAvailableModels,
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  const selectedModel = models.find((m) => m.id === selectedModelId) || models[0];

  const {
    isStreaming,
    streamedText,
    sources: streamSources,
    relatedQuestions: streamRelatedQuestions,
    searchResults: streamSearchResults,
    error: streamError,
    startStreaming,
    resetStream,
  } = useStreamingAnswer();

  const changeModel = useCallback((modelId: string) => {
    setSelectedModelId(modelId);
    localStorage.setItem('moogle_selected_model', modelId);
  }, []);

  const executeSearch = useCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) return;
      setQuery(searchQuery);

      // Check if selected model supports streaming
      const modelInfo = models.find((m) => m.id === selectedModelId);
      const supportsStreaming = modelInfo ? modelInfo.streaming : true;

      if (supportsStreaming) {
        setNonStreamData(null);
        setNonStreamError(null);
        await startStreaming(searchQuery, selectedModelId);
      } else {
        resetStream();
        setIsNonStreamLoading(true);
        setNonStreamError(null);
        try {
          const res = await performSearch(searchQuery, selectedModelId);
          setNonStreamData(res);
        } catch (err: any) {
          setNonStreamError(err.message || 'Failed to complete search.');
        } finally {
          setIsNonStreamLoading(false);
        }
      }
    },
    [models, selectedModelId, startStreaming, resetStream]
  );

  // Consolidated results state
  const isLoading = isStreaming || isNonStreamLoading;
  const error = streamError || nonStreamError;

  const answer = isStreaming || streamedText ? streamedText : nonStreamData?.answer || '';
  const sources = streamSources.length > 0 ? streamSources : nonStreamData?.sources || [];
  const relatedQuestions =
    streamRelatedQuestions.length > 0
      ? streamRelatedQuestions
      : nonStreamData?.relatedQuestions || [];
  const searchResults =
    streamSearchResults.length > 0 ? streamSearchResults : nonStreamData?.searchResults || [];

  const hasResult = !!query && (!!answer || sources.length > 0 || isLoading);

  const resetSearch = useCallback(() => {
    setQuery('');
    setNonStreamData(null);
    setNonStreamError(null);
    setIsNonStreamLoading(false);
    resetStream();
  }, [resetStream]);

  return {
    query,
    models,
    isLoadingModels,
    selectedModelId,
    selectedModel,
    changeModel,
    executeSearch,
    resetSearch,
    isLoading,
    isStreaming,
    error,
    answer,
    sources,
    relatedQuestions,
    searchResults,
    hasResult,
  };
}
