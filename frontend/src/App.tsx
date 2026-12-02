import React, { useState } from 'react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ProgressBar } from './components/shared/ProgressBar';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { SearchPage } from './routes/SearchPage';
import { SummarizerPage } from './routes/SummarizerPage';
import { useSearch } from './hooks/useSearch';
import { ViewMode } from './types';

export function App() {
  const [currentMode, setCurrentMode] = useState<ViewMode>('search');

  const searchState = useSearch();

  const isGlobalLoading = searchState.isLoading;

  return (
    <ErrorBoundary>
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 font-sans transition-colors duration-200">
        <ProgressBar isLoading={isGlobalLoading} />

        <Header
          currentMode={currentMode}
          onModeChange={setCurrentMode}
          onLogoClick={searchState.resetSearch}
          models={searchState.models}
          selectedModelId={searchState.selectedModelId}
          onModelChange={searchState.changeModel}
          isLoadingModels={searchState.isLoadingModels}
        />

        <main className="flex-1">
          {currentMode === 'search' ? (
            <SearchPage
              query={searchState.query}
              onSearch={searchState.executeSearch}
              isLoading={searchState.isLoading}
              isStreaming={searchState.isStreaming}
              error={searchState.error}
              warning={searchState.warning}
              activeProvider={searchState.activeProvider}
              activeModel={searchState.activeModel}
              answer={searchState.answer}
              sources={searchState.sources}
              relatedQuestions={searchState.relatedQuestions}
              searchResults={searchState.searchResults}
              hasResult={searchState.hasResult}
              selectedModel={searchState.selectedModel}
            />
          ) : (
            <SummarizerPage selectedModelId={searchState.selectedModelId} />
          )}
        </main>

        <Footer />
      </div>
    </ErrorBoundary>
  );
}

export default App;
