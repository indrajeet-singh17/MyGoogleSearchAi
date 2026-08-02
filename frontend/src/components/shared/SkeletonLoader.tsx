import React from 'react';

export const SkeletonLoader: React.FC = () => {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-pulse p-4">
      {/* Sources skeleton chips */}
      <div className="space-y-2">
        <div className="h-4 w-28 bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
          <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
          <div className="h-16 bg-slate-200 dark:bg-slate-800 rounded-lg"></div>
        </div>
      </div>

      {/* Answer skeleton lines */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 shadow-sm">
        <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="h-4 w-4/6 bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="h-24 w-full bg-slate-100 dark:bg-slate-800/60 rounded-lg"></div>
        <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-800 rounded"></div>
      </div>

      {/* Related questions skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-36 bg-slate-200 dark:bg-slate-800 rounded"></div>
        <div className="flex flex-wrap gap-2">
          <div className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
          <div className="h-8 w-52 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
          <div className="h-8 w-36 bg-slate-200 dark:bg-slate-800 rounded-full"></div>
        </div>
      </div>
    </div>
  );
};
