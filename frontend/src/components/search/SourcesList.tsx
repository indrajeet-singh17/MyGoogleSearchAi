import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { SearchResult } from '../../types';

interface SourcesListProps {
  sources: SearchResult[];
}

export const SourcesList: React.FC<SourcesListProps> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="w-full my-6">
      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <Globe className="w-3.5 h-3.5" />
        Verified Live Sources ({sources.length})
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {sources.map((source, idx) => (
          <a
            key={idx}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/50 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 dark:text-slate-500 mb-1">
                <span className="truncate max-w-[140px] text-brand-600 dark:text-brand-400 font-semibold">
                  [{idx + 1}] {source.domain}
                </span>
                <ExternalLink className="w-3 h-3 group-hover:text-brand-500 transition-colors shrink-0" />
              </div>
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-brand-600 dark:hover:text-brand-400 line-clamp-2 leading-snug">
                {source.title}
              </h4>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-2 leading-relaxed">
              {source.description}
            </p>
          </a>
        ))}
      </div>
    </div>
  );
};
