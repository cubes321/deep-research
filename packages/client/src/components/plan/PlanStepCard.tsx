import { Globe, FileText, Code, X, ChevronUp, ChevronDown } from 'lucide-react';
import type { PlanStep, PlanStepType } from '@deep-research/shared';

const agentIcons: Record<PlanStepType, typeof Globe> = {
  'web-search': Globe,
  'doc-analysis': FileText,
  'code-analysis': Code,
};

const agentLabels: Record<PlanStepType, string> = {
  'web-search': 'Web Search',
  'doc-analysis': 'Document Analysis',
  'code-analysis': 'Code Analysis',
};

interface PlanStepCardProps {
  step: PlanStep;
  editable: boolean;
  isFirst: boolean;
  isLast: boolean;
  onUpdate: (updates: Partial<PlanStep>) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function PlanStepCard({
  step,
  editable,
  isFirst,
  isLast,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: PlanStepCardProps) {
  const Icon = agentIcons[step.agentType] || Globe;

  const statusColors = {
    pending: 'bg-gray-700 border-gray-600',
    running: 'bg-blue-900/30 border-blue-500 animate-pulse',
    completed: 'bg-green-900/20 border-green-600',
  };

  const statusIndicator = {
    pending: 'bg-gray-600',
    running: 'bg-blue-500 animate-pulse',
    completed: 'bg-green-500',
  };

  return (
    <div className={`rounded-lg border p-4 ${statusColors[step.status]} transition-all`}>
      <div className="flex items-start gap-3">
        {/* Step number + status indicator */}
        <div className="flex flex-col items-center gap-1">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${statusIndicator[step.status]} text-white`}
          >
            {step.status === 'completed' ? '✓' : step.stepNumber}
          </div>
          {editable && (
            <div className="flex flex-col gap-0.5 mt-1">
              <button
                onClick={onMoveUp}
                disabled={isFirst}
                className="text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move up"
              >
                <ChevronUp size={14} />
              </button>
              <button
                onClick={onMoveDown}
                disabled={isLast}
                className="text-gray-500 hover:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move down"
              >
                <ChevronDown size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Icon size={14} className="text-gray-400" />
            {editable ? (
              <select
                value={step.agentType}
                onChange={(e) => onUpdate({ agentType: e.target.value as PlanStepType })}
                className="bg-gray-800 border border-gray-600 rounded px-2 py-0.5 text-xs text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="web-search">Web Search</option>
                <option value="doc-analysis">Document Analysis</option>
                <option value="code-analysis">Code Analysis</option>
              </select>
            ) : (
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">
                {agentLabels[step.agentType]}
              </span>
            )}
          </div>

          {editable ? (
            <>
              <textarea
                value={step.task}
                onChange={(e) => onUpdate({ task: e.target.value })}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 mb-2"
                rows={2}
                placeholder="What to search or analyze..."
              />
              <textarea
                value={step.reasoning}
                onChange={(e) => onUpdate({ reasoning: e.target.value })}
                className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-xs text-gray-400 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                rows={1}
                placeholder="Why this step matters..."
              />
            </>
          ) : (
            <>
              <p className="text-sm text-gray-200 mb-1">{step.task}</p>
              <p className="text-xs text-gray-500 italic">{step.reasoning}</p>
            </>
          )}
        </div>

        {/* Delete button */}
        {editable && (
          <button
            onClick={onDelete}
            className="text-gray-600 hover:text-red-400 transition-colors mt-1"
            title="Remove step"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
