import { useState } from 'react';
import { Plus, Check, X, ClipboardList } from 'lucide-react';
import { PlanStepCard } from './PlanStepCard';
import type { ResearchPlan, PlanStep } from '@deep-research/shared';

interface PlanEditorProps {
  plan: ResearchPlan;
  onApprove: (plan: ResearchPlan) => void;
  onReject: () => void;
}

export function PlanEditor({ plan: initialPlan, onApprove, onReject }: PlanEditorProps) {
  const [plan, setPlan] = useState<ResearchPlan>({ ...initialPlan });

  const updateStep = (index: number, updates: Partial<PlanStep>) => {
    const newSteps = [...plan.steps];
    newSteps[index] = { ...newSteps[index], ...updates };
    setPlan({ ...plan, steps: newSteps });
  };

  const deleteStep = (index: number) => {
    const newSteps = plan.steps.filter((_, i) => i !== index);
    // Renumber
    newSteps.forEach((s, i) => (s.stepNumber = i + 1));
    setPlan({ ...plan, steps: newSteps });
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const newSteps = [...plan.steps];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newSteps.length) return;
    [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
    // Renumber
    newSteps.forEach((s, i) => (s.stepNumber = i + 1));
    setPlan({ ...plan, steps: newSteps });
  };

  const addStep = () => {
    const newStep: PlanStep = {
      id: crypto.randomUUID(),
      stepNumber: plan.steps.length + 1,
      agentType: 'web-search',
      task: '',
      reasoning: '',
      status: 'pending',
    };
    setPlan({ ...plan, steps: [...plan.steps, newStep] });
  };

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
      <div className="flex items-center gap-2 mb-4">
        <ClipboardList size={16} className="text-blue-400" />
        <span className="text-sm font-medium text-gray-300">Research Plan</span>
        <span className="text-xs text-gray-500 ml-2">Review and edit before starting</span>
      </div>

      {/* Plan summary */}
      <div className="mb-4">
        <label className="text-xs text-gray-500 uppercase tracking-wide mb-1 block">
          Plan Summary
        </label>
        <input
          type="text"
          value={plan.summary}
          onChange={(e) => setPlan({ ...plan, summary: e.target.value })}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* Steps */}
      <div className="space-y-3 mb-4">
        {plan.steps.map((step, index) => (
          <PlanStepCard
            key={step.id}
            step={step}
            editable={true}
            isFirst={index === 0}
            isLast={index === plan.steps.length - 1}
            onUpdate={(updates) => updateStep(index, updates)}
            onDelete={() => deleteStep(index)}
            onMoveUp={() => moveStep(index, -1)}
            onMoveDown={() => moveStep(index, 1)}
          />
        ))}
      </div>

      {/* Add step */}
      <button
        onClick={addStep}
        className="w-full flex items-center justify-center gap-2 py-2 border border-dashed border-gray-700 rounded-lg text-sm text-gray-500 hover:text-gray-300 hover:border-gray-500 transition-colors mb-4"
      >
        <Plus size={14} />
        Add Step
      </button>

      {/* Synthesis guidance */}
      <div className="mb-6">
        <label className="text-xs text-gray-500 uppercase tracking-wide mb-1 block">
          Synthesis Guidance
        </label>
        <textarea
          value={plan.synthesisGuidance}
          onChange={(e) => setPlan({ ...plan, synthesisGuidance: e.target.value })}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
          rows={2}
          placeholder="How should the final report be structured..."
        />
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => onApprove(plan)}
          disabled={plan.steps.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Check size={16} />
          Approve & Start Research
        </button>
        <button
          onClick={onReject}
          className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition-colors"
        >
          <X size={16} />
          Cancel
        </button>
      </div>
    </div>
  );
}
