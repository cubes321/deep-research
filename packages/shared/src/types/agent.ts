export type AgentName =
  | 'orchestrator'
  | 'web-search'
  | 'doc-analyzer'
  | 'code-analyzer'
  | 'synthesizer'
  | 'planner';

export type AgentStatus =
  | 'idle'
  | 'thinking'
  | 'tool-calling'
  | 'complete'
  | 'error';

export interface AgentLogEntry {
  agentName: AgentName;
  timestamp: string;
  action: string;
  detail?: string;
}
