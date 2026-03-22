import type { AgentName } from './agent.js';

export type SourceType = 'web' | 'document' | 'code';

export interface Source {
  id: string;
  type: SourceType;
  title: string;
  location: string;
  snippet: string;
  discoveredBy: AgentName;
  timestamp: string;
}
