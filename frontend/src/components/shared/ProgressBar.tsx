import React from 'react';

interface ProgressBarProps {
  isLoading: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ isLoading }) => {
  if (!isLoading) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-slate-200 dark:bg-slate-800 overflow-hidden">
      <div className="h-full bg-brand-600 animate-pulse w-full origin-left transform transition-transform duration-300"></div>
    </div>
  );
};
