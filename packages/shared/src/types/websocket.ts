import type { AgentName, AgentStatus, AgentLogEntry } from './agent.js';
import type { Source } from './source.js';
import type { ResearchConfig, UploadedFile } from './research.js';
import type { ResearchPlan } from './plan.js';

// Server -> Client events
export type ServerEvent =
  | {
      type: 'agentStatusUpdate';
      sessionId: string;
      agentName: AgentName;
      status: AgentStatus;
      action: string;
    }
  | {
      type: 'sourceDiscovered';
      sessionId: string;
      source: Source;
    }
  | {
      type: 'reportChunk';
      sessionId: string;
      chunk: string;
      done: boolean;
    }
  | {
      type: 'researchComplete';
      sessionId: string;
      report: string;
      sources: Source[];
      agentLogs: AgentLogEntry[];
    }
  | {
      type: 'error';
      sessionId: string;
      message: string;
      agentName?: AgentName;
    }
  | {
      type: 'progressUpdate';
      sessionId: string;
      elapsedMs: number;
      toolCallCount: number;
      activeAgent: AgentName | null;
      phase: 'planning' | 'researching' | 'synthesizing' | 'complete';
      estimatedProgress: number;
    }
  | {
      type: 'followUpChunk';
      sessionId: string;
      followUpId: string;
      chunk: string;
      done: boolean;
    }
  | {
      type: 'followUpComplete';
      sessionId: string;
      followUpId: string;
      answer: string;
    }
  | {
      type: 'planGenerated';
      sessionId: string;
      plan: ResearchPlan;
    }
  | {
      type: 'planStepStarted';
      sessionId: string;
      stepId: string;
    }
  | {
      type: 'planStepCompleted';
      sessionId: string;
      stepId: string;
    };

// Client -> Server events
export type ClientEvent =
  | {
      type: 'startResearch';
      sessionId: string;
      query: string;
      model: string;
      config?: Partial<ResearchConfig>;
      files?: UploadedFile[];
    }
  | {
      type: 'cancelResearch';
      sessionId: string;
    }
  | {
      type: 'resumeResearch';
      sessionId: string;
      model: string;
    }
  | {
      type: 'followUpResearch';
      sessionId: string;
      question: string;
      model: string;
    }
  | {
      type: 'approvePlan';
      sessionId: string;
      plan: ResearchPlan;
      model: string;
    }
  | {
      type: 'rejectPlan';
      sessionId: string;
    };
