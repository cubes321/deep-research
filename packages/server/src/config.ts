import { config } from 'dotenv';
import { DEFAULT_LM_STUDIO_URL, DEFAULT_SERVER_PORT, DEFAULT_CONFIG } from '@deep-research/shared';

config({ path: '../../.env' });

export const serverConfig = {
  port: Number(process.env.PORT) || DEFAULT_SERVER_PORT,
  // LLM API endpoint — supports any OpenAI-compatible API.
  // LLM_API_URL takes priority over LM_STUDIO_URL for backwards compatibility.
  lmStudioUrl: process.env.LLM_API_URL || process.env.LM_STUDIO_URL || DEFAULT_LM_STUDIO_URL,
  // Optional API key for authenticated endpoints (OpenRouter, Together, etc.)
  llmApiKey: process.env.LLM_API_KEY || '',
  searchProvider: process.env.SEARCH_PROVIDER || DEFAULT_CONFIG.searchProvider,
  braveApiKey: process.env.BRAVE_API_KEY || '',
  tavilyApiKey: process.env.TAVILY_API_KEY || '',
  searxngUrl: process.env.SEARXNG_URL || 'http://localhost:8080',
  agentConcurrency: Number(process.env.AGENT_CONCURRENCY) || DEFAULT_CONFIG.concurrency,
  maxIterations: Number(process.env.MAX_ITERATIONS) || DEFAULT_CONFIG.maxIterations,
  llmTimeout: Number(process.env.LLM_TIMEOUT) || 300_000, // 5 minutes default
  uploadDir: '../../data/uploads',
  dbPath: '../../data/research.db',
};
