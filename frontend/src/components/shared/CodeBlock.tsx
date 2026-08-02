import React from 'react';
import { CopyButton } from './CopyButton';

interface CodeBlockProps {
  language?: string;
  value: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ language = 'code', value }) => {
  return (
    <div className="relative my-4 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 text-slate-100 font-mono text-sm">
      <div className="flex items-center justify-between px-4 py-1.5 bg-slate-800/80 border-b border-slate-700 text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wider">{language}</span>
        <CopyButton textToCopy={value} label="Copy code" className="bg-slate-700 text-slate-200 hover:bg-slate-600" />
      </div>
      <pre className="p-4 overflow-x-auto">
        <code>{value}</code>
      </pre>
    </div>
  );
};
