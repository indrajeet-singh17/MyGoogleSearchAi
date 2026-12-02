import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAvailableModels, performSearch } from '../lib/apiClient';
import { useStreamingAnswer } from './useStreamingAnswer';
import { ModelOption, SearchResponse } from '../types';

export function useSearch() {
  const [query, setQuery] = useState<string>('');
  const [selectedModelId, setSelectedModelId] = useState<string>(() => {
    return localStorage.getItem('moogle_selected_model') || 'auto';
  });

  const [nonStreamData, setNonStreamData] = useState<SearchResponse | null>(null);
  const [isNonStreamLoading, setIsNonStreamLoading] = useState<boolean>(false);
  const [nonStreamError, setNonStreamError] = useState<string | null>(null);

  const { data: models = [], isLoading: isLoadingModels } = useQuery<ModelOption[]>({
    queryKey: ['models'],
    queryFn: fetchAvailableModels,
    staleTime: 1000 * 60 * 60,
  });

  // Migrate stale/retired model IDs (e.g. google/gemini-flash-1.5) saved in localStorage
  useEffect(() => {
    if (models.length > 0 && !models.some((m) => m.id === selectedModelId)) {
      const fallbackId = models[0].id;
      setSelectedModelId(fallbackId);
      localStorage.setItem('moogle_selected_model', fallbackId);
    }
  }, [models, selectedModelId]);

  const selectedModel = models.find((m) => m.id === selectedModelId) || models[0];

  const {
    isStreaming,
    streamedText,
    sources: streamSources,
    relatedQuestions: streamRelatedQuestions,
    searchResults: streamSearchResults,
    activeProvider: streamProvider,
    activeModel: streamModel,
    warning: streamWarning,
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
  const activeProvider = streamProvider || nonStreamData?.provider;
  const activeModel = streamModel || nonStreamData?.model;
  const warning = streamWarning || nonStreamData?.warning;

  const hasResult = !!query && (!!answer || sources.length > 0 || isLoading || !!error || !!warning);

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
    warning,
    activeProvider,
    activeModel,
    answer,
    sources,
    relatedQuestions,
    searchResults,
    hasResult,
  };
}
