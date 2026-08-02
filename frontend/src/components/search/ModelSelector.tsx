import React from 'react';
import { Cpu, ChevronDown } from 'lucide-react';
import { ModelOption } from '../../types';

interface ModelSelectorProps {
  models: ModelOption[];
  selectedModelId: string;
  onModelChange: (id: string) => void;
  isLoading?: boolean;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models,
  selectedModelId,
  onModelChange,
  isLoading,
}) => {
  const selectedModel = models.find((m) => m.id === selectedModelId) || models[0];

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-sm">
        <Cpu className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
        <select
          value={selectedModelId}
          onChange={(e) => onModelChange(e.target.value)}
          disabled={isLoading}
          className="bg-transparent pr-4 focus:outline-none cursor-pointer appearance-none font-semibold truncate max-w-[130px] sm:max-w-[180px]"
        >
          {models.map((m) => (
            <option
              key={m.id}
              value={m.id}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 py-1"
            >
              {m.label} ({m.provider})
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none -ml-4" />
      </div>
    </div>
  );
};
