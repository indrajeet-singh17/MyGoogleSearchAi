import React from 'react';
import { Search, Link as LinkIcon, Sparkles } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { ModelSelector } from '../search/ModelSelector';
import { ModelOption, ViewMode } from '../../types';

interface HeaderProps {
  currentMode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  onLogoClick?: () => void;
  models: ModelOption[];
  selectedModelId: string;
  onModelChange: (id: string) => void;
  isLoadingModels?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentMode,
  onModeChange,
  onLogoClick,
  models,
  selectedModelId,
  onModelChange,
  isLoadingModels,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-6">
          <button
            onClick={() => {
              onModeChange('search');
              onLogoClick?.();
            }}
            className="flex items-center gap-2 font-bold text-lg text-slate-900 dark:text-white tracking-tight hover:opacity-90 transition-opacity"
          >
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <span>MyGoogle<span className="text-brand-600 font-normal">SearchAi</span></span>
          </button>

          {/* Mode Switcher Tabs */}
          <nav className="hidden sm:flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-xs font-medium">
            <button
              onClick={() => onModeChange('search')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all ${
                currentMode === 'search'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>AI Search</span>
            </button>

            <button
              onClick={() => onModeChange('summarize')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md transition-all ${
                currentMode === 'summarize'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>URL Summarizer</span>
            </button>
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <ModelSelector
            models={models}
            selectedModelId={selectedModelId}
            onModelChange={onModelChange}
            isLoading={isLoadingModels}
          />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
