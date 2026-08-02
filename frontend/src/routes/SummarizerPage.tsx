import React from 'react';
import { UrlInputForm } from '../components/summarizer/UrlInputForm';
import { SummaryResult } from '../components/summarizer/SummaryResult';
import { SkeletonLoader } from '../components/shared/SkeletonLoader';
import { ErrorState } from '../components/shared/ErrorState';
import { useUrlSummarizer } from '../hooks/useUrlSummarizer';

interface SummarizerPageProps {
  selectedModelId?: string;
}

export const SummarizerPage: React.FC<SummarizerPageProps> = ({ selectedModelId }) => {
  const { url, isLoading, error, data, executeSummarize } = useUrlSummarizer();

  const handleSummarize = (targetUrl: string) => {
    executeSummarize(targetUrl, selectedModelId);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
      <UrlInputForm onSummarize={handleSummarize} isLoading={isLoading} />

      {error && <ErrorState message={error} onRetry={() => handleSummarize(url)} />}

      {isLoading && <SkeletonLoader />}

      {data && !isLoading && <SummaryResult data={data} />}
    </div>
  );
};
