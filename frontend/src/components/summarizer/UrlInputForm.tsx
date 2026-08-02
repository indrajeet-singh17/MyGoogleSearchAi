import React, { useState } from 'react';
import { Link as LinkIcon, Sparkles, ArrowRight } from 'lucide-react';

interface UrlInputFormProps {
  onSummarize: (url: string) => void;
  isLoading?: boolean;
}

export const UrlInputForm: React.FC<UrlInputFormProps> = ({ onSummarize, isLoading }) => {
  const [url, setUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a URL to summarize.');
      return;
    }
    try {
      new URL(trimmed);
    } catch {
      setErrorMsg('Please enter a valid URL (e.g., https://example.com/article).');
      return;
    }

    setErrorMsg(null);
    onSummarize(trimmed);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-xs font-semibold mb-2">
          <LinkIcon className="w-3.5 h-3.5" />
          <span>URL Summarizer</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Summarize any Web Page or Article
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
          Paste an article or documentation link to get an AI synthesis, key takeaways, and essential highlights.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative group">
        <div className="relative flex items-center rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-md group-hover:border-brand-500/50 group-focus-within:border-brand-600 transition-all duration-200 overflow-hidden">
          <div className="pl-4 text-slate-400 dark:text-slate-500">
            <LinkIcon className="w-5 h-5" />
          </div>

          <input
            type="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="https://example.com/article-or-paper"
            disabled={isLoading}
            className="w-full py-4 px-3 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base focus:outline-none"
          />

          <button
            type="submit"
            disabled={isLoading || !url.trim()}
            className="mr-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium text-xs shadow-sm transition-all flex items-center gap-1.5 shrink-0"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Extracting...</span>
              </>
            ) : (
              <>
                <span>Summarize</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <p className="mt-2 text-xs text-red-500 font-medium pl-3 animate-in fade-in">
            {errorMsg}
          </p>
        )}
      </form>
    </div>
  );
};
