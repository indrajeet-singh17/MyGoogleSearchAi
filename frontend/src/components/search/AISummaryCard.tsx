import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Sparkles } from 'lucide-react';
import { CodeBlock } from '../shared/CodeBlock';
import { CopyButton } from '../shared/CopyButton';
import { ExportMenu } from '../shared/ExportMenu';
import { ModelOption } from '../../types';

interface AISummaryCardProps {
  answer: string;
  isStreaming?: boolean;
  model?: ModelOption;
  activeProvider?: string;
  activeModel?: string;
  query: string;
}

export const AISummaryCard: React.FC<AISummaryCardProps> = ({
  answer,
  isStreaming,
  model,
  activeProvider,
  activeModel,
  query,
}) => {
  if (!answer && !isStreaming) return null;

  const displayLabel = activeModel || model?.label;
  const displayProvider = activeProvider || model?.provider;

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm transition-all">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              AI Synthesized Answer
            </h2>
            {displayLabel && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Generated using {displayLabel}
                {displayProvider ? ` (${displayProvider})` : ''}
              </span>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <CopyButton textToCopy={answer} label="Copy Answer" />
          <ExportMenu title={query} content={answer} />
        </div>
      </div>

      {/* Markdown Body */}
      <div className="prose prose-slate dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-sm leading-relaxed">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            code({ node, className, children, ...props }) {
              const match = /language-(\w+)/.exec(className || '');
              const codeString = String(children).replace(/\n$/, '');
              if (match) {
                return <CodeBlock language={match[1]} value={codeString} />;
              }
              return (
                <code
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-brand-600 dark:text-brand-400 font-mono text-xs"
                  {...props}
                >
                  {children}
                </code>
              );
            },
          }}
        >
          {answer}
        </Markdown>

        {isStreaming && <span className="animate-cursor-blink" />}
      </div>
    </div>
  );
};
