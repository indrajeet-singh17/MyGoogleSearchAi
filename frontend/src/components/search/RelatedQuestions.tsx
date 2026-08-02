import React from 'react';
import { HelpCircle, ArrowRight } from 'lucide-react';

interface RelatedQuestionsProps {
  questions: string[];
  onQuestionClick: (q: string) => void;
}

export const RelatedQuestions: React.FC<RelatedQuestionsProps> = ({
  questions,
  onQuestionClick,
}) => {
  if (!questions || questions.length === 0) return null;

  return (
    <div className="w-full my-6 p-4 rounded-xl bg-slate-100/70 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800">
      <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <HelpCircle className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
        Explore Related Questions
      </h3>

      <div className="flex flex-col gap-2">
        {questions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => onQuestionClick(q)}
            className="group w-full text-left px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 text-xs text-slate-700 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 font-medium transition-all flex items-center justify-between shadow-sm"
          >
            <span>{q}</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
          </button>
        ))}
      </div>
    </div>
  );
};
