import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ExternalLink, CheckCircle2, ListFilter } from 'lucide-react';
import { SummarizeResponse } from '../../types';
import { CopyButton } from '../shared/CopyButton';
import { ExportMenu } from '../shared/ExportMenu';

interface SummaryResultProps {
  data: SummarizeResponse;
}

export const SummaryResult: React.FC<SummaryResultProps> = ({ data }) => {
  const fullExportContent = `# ${data.sourceTitle}\nSource: ${data.sourceUrl}\n\n## Summary\n${data.summary}\n\n## Key Takeaways\n${data.keyTakeaways.map((t) => `- ${t}`).join('\n')}\n\n## Important Points\n${data.importantPoints.map((p) => `- ${p}`).join('\n')}`;

  return (
    <div className="w-full max-w-4xl mx-auto my-8 space-y-6 animate-in fade-in slide-in-from-bottom-2">
      {/* Header Card */}
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
              Article Synthesis
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {data.sourceTitle}
            </h2>
            <a
              href={data.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 mt-1"
            >
              <span>{data.sourceUrl}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CopyButton textToCopy={fullExportContent} label="Copy All" />
            <ExportMenu title={data.sourceTitle} content={fullExportContent} />
          </div>
        </div>

        {/* Overview Summary */}
        <div className="prose prose-slate dark:prose-invert max-w-none text-sm leading-relaxed">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            Overview Summary
          </h3>
          <Markdown remarkPlugins={[remarkGfm]}>{data.summary}</Markdown>
        </div>
      </div>

      {/* Takeaways & Important Points Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Key Takeaways */}
        {data.keyTakeaways && data.keyTakeaways.length > 0 && (
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Key Takeaways
            </h3>
            <ul className="space-y-2.5">
              {data.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Important Points */}
        {data.importantPoints && data.importantPoints.length > 0 && (
          <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ListFilter className="w-4 h-4 text-brand-500" />
              Important Highlights
            </h3>
            <ul className="space-y-2.5">
              {data.importantPoints.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
