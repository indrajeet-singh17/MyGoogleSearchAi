import React from 'react';
import { motion } from 'framer-motion';
import { SearchBar } from '../components/search/SearchBar';
import { AISummaryCard } from '../components/search/AISummaryCard';
import { SourcesList } from '../components/search/SourcesList';
import { RelatedQuestions } from '../components/search/RelatedQuestions';
import { SearchResultsList } from '../components/search/SearchResultsList';
import { SkeletonLoader } from '../components/shared/SkeletonLoader';
import { ErrorState } from '../components/shared/ErrorState';
import { ModelOption } from '../types';
import { Sparkles, AlertTriangle } from 'lucide-react';

interface SearchPageProps {
  query: string;
  onSearch: (q: string) => void;
  isLoading: boolean;
  isStreaming: boolean;
  error: string | null;
  warning?: string;
  activeProvider?: string;
  activeModel?: string;
  answer: string;
  sources: any[];
  relatedQuestions: string[];
  searchResults: any[];
  hasResult: boolean;
  selectedModel: ModelOption;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  query,
  onSearch,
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
  selectedModel,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* Landing State when no search executed yet */}
      {!hasResult && !isLoading && !error && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center py-12 sm:py-16 space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-xs font-semibold shadow-sm border border-brand-100 dark:border-brand-900/40">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Stateless AI Search Engine</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            What do you want to learn today?
          </h1>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
            Get instant, synthesized AI answers backed by live web sources. Zero tracking, zero login required.
          </p>

          <div className="pt-4">
            <SearchBar onSearch={onSearch} isLoading={isLoading} />
          </div>
        </motion.div>
      )}

      {/* Active Search Result View */}
      {hasResult && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          {/* Top Compact Search Input */}
          <div className="sticky top-20 z-30 pb-2 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-sm">
            <SearchBar initialQuery={query} onSearch={onSearch} isLoading={isLoading} compact />
          </div>

          {/* Error display */}
          {error && <ErrorState message={error} onRetry={() => onSearch(query)} />}

          {/* Warning display (e.g. AI-only or search-only fallback) */}
          {warning && !error && (
            <div className="w-full p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{warning}</span>
            </div>
          )}

          {/* Skeleton Loader during initial pending state */}
          {isLoading && !answer && <SkeletonLoader />}

          {/* Sources list */}
          {sources.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <SourcesList sources={sources} />
            </motion.div>
          )}

          {/* AI Answer Summary Card */}
          {(answer || isStreaming) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              <AISummaryCard
                answer={answer}
                isStreaming={isStreaming}
                model={selectedModel}
                activeProvider={activeProvider}
                activeModel={activeModel}
                query={query}
              />
            </motion.div>
          )}

          {/* Related Follow-up Questions */}
          {relatedQuestions.length > 0 && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.3 }}
            >
              <RelatedQuestions questions={relatedQuestions} onQuestionClick={onSearch} />
            </motion.div>
          )}

          {/* Raw Search Results */}
          {searchResults.length > 0 && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.4 }}
            >
              <SearchResultsList results={searchResults} />
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
};
