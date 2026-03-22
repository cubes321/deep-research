import type { AgentName } from './types/agent.js';
import type { ResearchConfig } from './types/research.js';

export const AGENT_NAMES: AgentName[] = [
  'orchestrator',
  'web-search',
  'doc-analyzer',
  'code-analyzer',
  'synthesizer',
  'planner',
];

export const AGENT_DISPLAY_NAMES: Record<AgentName, string> = {
  orchestrator: 'Orchestrator',
  'web-search': 'Web Searcher',
  'doc-analyzer': 'Doc Analyzer',
  'code-analyzer': 'Code Analyzer',
  synthesizer: 'Synthesizer',
  planner: 'Planner',
};

export const DEFAULT_CONFIG: ResearchConfig = {
  concurrency: 2,
  searchProvider: 'brave',
  maxSearchResults: 10,
  maxIterations: 20,
};

export const DEFAULT_LM_STUDIO_URL = 'http://localhost:1234';
export const DEFAULT_SERVER_PORT = 3001;
