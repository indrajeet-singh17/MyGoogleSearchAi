import React, { useState, useRef, useEffect } from 'react';
import { Download, FileText, FileCode, FileSpreadsheet } from 'lucide-react';
import { downloadAsMarkdown, downloadAsPlainText } from '../../lib/markdownExport';
import { exportToPDF } from '../../lib/pdfExport';

interface ExportMenuProps {
  title: string;
  content: string;
}

export const ExportMenu: React.FC<ExportMenuProps> = ({ title, content }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExport = (type: 'md' | 'txt' | 'pdf') => {
    setIsOpen(false);
    const safeTitle = title || 'intellisearch_ai';
    if (type === 'md') {
      downloadAsMarkdown(safeTitle, content);
    } else if (type === 'txt') {
      downloadAsPlainText(safeTitle, content);
    } else if (type === 'pdf') {
      exportToPDF(safeTitle, content);
    }
  };

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80 rounded-md shadow-sm transition-colors"
      >
        <Download className="w-3.5 h-3.5 text-slate-500" />
        <span>Export</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-44 rounded-md shadow-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 py-1 z-50 animate-in fade-in slide-in-from-top-1">
          <button
            onClick={() => handleExport('md')}
            className="w-full text-left px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <FileCode className="w-4 h-4 text-blue-500" />
            <span>Markdown (.md)</span>
          </button>
          <button
            onClick={() => handleExport('txt')}
            className="w-full text-left px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Plain Text (.txt)</span>
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="w-full text-left px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-red-500" />
            <span>PDF Document (.pdf)</span>
          </button>
        </div>
      )}
    </div>
  );
};
