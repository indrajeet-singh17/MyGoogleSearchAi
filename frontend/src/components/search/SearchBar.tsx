import React, { useState, useEffect } from 'react';
import { Search, ArrowRight, X, Sparkles } from 'lucide-react';

interface SearchBarProps {
  initialQuery?: string;
  onSearch: (query: string) => void;
  isLoading?: boolean;
  compact?: boolean;
}

const EXAMPLE_QUERIES = [
  'Explain Quantum Computing in plain English',
  'What are React 19 Server Actions & hooks?',
  'How do Transformer models work in AI?',
  'Compare Rust vs Go for backend microservices',
];

export const SearchBar: React.FC<SearchBarProps> = ({
  initialQuery = '',
  onSearch,
  isLoading,
  compact = false,
}) => {
  const [input, setInput] = useState(initialQuery);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setInput(initialQuery);
  }, [initialQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a search query or question.');
      return;
    }
    setErrorMsg(null);
    onSearch(trimmed);
  };

  const handleChipClick = (queryText: string) => {
    setInput(queryText);
    setErrorMsg(null);
    onSearch(queryText);
  };

  return (
    <div className={`w-full ${compact ? 'max-w-3xl' : 'max-w-2xl'} mx-auto`}>
      <form onSubmit={handleSubmit} className="relative group">
        <div className="relative flex items-center rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-md group-hover:border-brand-500/50 group-focus-within:border-brand-600 transition-all duration-200 overflow-hidden">
          <div className="pl-4 text-slate-400 dark:text-slate-500">
            <Search className="w-5 h-5" />
          </div>

          <input
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Ask anything... (e.g., How does quantum superposition work?)"
            disabled={isLoading}
            className="w-full py-4 px-3 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base focus:outline-none"
          />

          {input && !isLoading && (
            <button
              type="button"
              onClick={() => setInput('')}
              className="p-1 mr-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="mr-2 p-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white shadow-sm transition-all flex items-center justify-center shrink-0"
          >
            {isLoading ? (
              <Sparkles className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
          </button>
        </div>

        {errorMsg && (
          <p className="mt-2 text-xs text-red-500 font-medium pl-3 animate-in fade-in">
            {errorMsg}
          </p>
        )}
      </form>

      {/* Example Query Chips (when not compact or landing state) */}
      {!compact && (
        <div className="mt-6">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2.5 text-center sm:text-left">
            Try searching:
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            {EXAMPLE_QUERIES.map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleChipClick(q)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-brand-500/50 hover:text-brand-600 dark:hover:text-brand-400 shadow-sm transition-all"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
