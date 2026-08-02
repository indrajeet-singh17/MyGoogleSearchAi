import { useState, useCallback } from 'react';
import { performSummarize } from '../lib/apiClient';
import { SummarizeResponse } from '../types';

export function useUrlSummarizer() {
  const [url, setUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SummarizeResponse | null>(null);

  const executeSummarize = useCallback(async (targetUrl: string, modelId?: string) => {
    if (!targetUrl.trim()) return;
    setUrl(targetUrl);
    setIsLoading(true);
    setError(null);
    setData(null);

    try {
      const result = await performSummarize(targetUrl, modelId);
      setData(result);
    } catch (err: any) {
      setError(err.message || 'Failed to summarize the provided URL.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    url,
    isLoading,
    error,
    data,
    executeSummarize,
  };
}
