import React from 'react';
import { SearchResultItem } from './SearchResultItem';
import { SearchResult } from '../../types';

interface SearchResultsListProps {
  results: SearchResult[];
}

export const SearchResultsList: React.FC<SearchResultsListProps> = ({ results }) => {
  if (!results || results.length === 0) return null;

  return (
    <div className="w-full my-8">
      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
        Raw Search Results ({results.length})
      </h3>
      <div className="space-y-3">
        {results.map((item, idx) => (
          <SearchResultItem key={idx} result={item} index={idx} />
        ))}
      </div>
    </div>
  );
};
