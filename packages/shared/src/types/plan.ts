export type PlanStepType = 'web-search' | 'doc-analysis' | 'code-analysis';

export interface PlanStep {
  id: string;
  stepNumber: number;
  agentType: PlanStepType;
  task: string;
  reasoning: string;
  status: 'pending' | 'running' | 'completed';
}

export interface ResearchPlan {
  query: string;
  summary: string;
  steps: PlanStep[];
  synthesisGuidance: string;
}
