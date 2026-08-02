import React from 'react';
import { ExternalLink } from 'lucide-react';
import { SearchResult } from '../../types';

interface SearchResultItemProps {
  result: SearchResult;
  index: number;
}

export const SearchResultItem: React.FC<SearchResultItemProps> = ({ result, index }) => {
  return (
    <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 mb-1">
        <span className="font-semibold text-brand-600 dark:text-brand-400">
          [{index + 1}] {result.domain}
        </span>
        <a
          href={result.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-slate-500 hover:text-brand-600 transition-colors"
        >
          <span>Open Link</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <a
        href={result.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm font-semibold text-slate-900 dark:text-white hover:text-brand-600 dark:hover:text-brand-400 transition-colors line-clamp-1"
      >
        {result.title}
      </a>
      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
        {result.description}
      </p>
    </div>
  );
};
