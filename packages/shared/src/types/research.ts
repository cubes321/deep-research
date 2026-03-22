import type { AgentLogEntry } from './agent.js';
import type { Source } from './source.js';
import type { ResearchPlan } from './plan.js';

export type ResearchStatus = 'pending' | 'planning' | 'awaiting_approval' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface ResearchConfig {
  concurrency: number;
  searchProvider: string;
  maxSearchResults: number;
  maxIterations: number;
  templateId?: string;
}

export interface UploadedFile {
  id: string;
  originalName: string;
  mimeType: string;
  path: string;
  size: number;
}

export interface FollowUpEntry {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
}

export interface ResearchSession {
  id: string;
  query: string;
  status: ResearchStatus;
  model: string | null;
  config: ResearchConfig;
  report: string | null;
  sources: Source[];
  agentLogs: AgentLogEntry[];
  files: UploadedFile[];
  followUps: FollowUpEntry[];
  plan: ResearchPlan | null;
  createdAt: string;
  updatedAt: string;
}
