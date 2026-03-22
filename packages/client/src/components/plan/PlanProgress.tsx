import { useState } from 'react';
import { ClipboardList, ChevronDown, ChevronUp } from 'lucide-react';
import { PlanStepCard } from './PlanStepCard';
import type { ResearchPlan } from '@deep-research/shared';

interface PlanProgressProps {
  plan: ResearchPlan;
}

export function PlanProgress({ plan }: PlanProgressProps) {
  const [expanded, setExpanded] = useState(false);
  const completedCount = plan.steps.filter((s) => s.status === 'completed').length;
  const runningStep = plan.steps.find((s) => s.status === 'running');
  const totalCount = plan.steps.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <ClipboardList size={14} className="text-blue-400 shrink-0" />
          <span className="text-xs font-medium text-gray-400 uppercase tracking-wider shrink-0">Plan</span>
          <span className="text-xs text-gray-500 shrink-0">
            {completedCount}/{totalCount} steps
          </span>

          {/* Inline progress bar */}
          <div className="w-24 h-1.5 bg-gray-800 rounded-full overflow-hidden shrink-0">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Show current step when collapsed */}
          {!expanded && runningStep && (
            <span className="text-xs text-gray-500 truncate">
              {runningStep.task}
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp size={14} className="text-gray-500 shrink-0" />
        ) : (
          <ChevronDown size={14} className="text-gray-500 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-gray-800 p-4 space-y-2">
          {plan.steps.map((step, index) => (
            <PlanStepCard
              key={step.id}
              step={step}
              editable={false}
              isFirst={index === 0}
              isLast={index === plan.steps.length - 1}
              onUpdate={() => {}}
              onDelete={() => {}}
              onMoveUp={() => {}}
              onMoveDown={() => {}}
            />
          ))}
        </div>
      )}
    </div>
  );
}
