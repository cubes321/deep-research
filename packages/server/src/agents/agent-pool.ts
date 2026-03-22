import pLimit from 'p-limit';
import { BaseAgent } from './base-agent.js';

export class AgentPool {
  private limiter: ReturnType<typeof pLimit>;
  private activeAgents: Map<string, BaseAgent[]> = new Map();

  constructor(concurrency: number = 2) {
    this.limiter = pLimit(concurrency);
  }

  async submit(agent: BaseAgent, input: string, sessionId: string): Promise<string> {
    // Track agent for cancellation
    const agents = this.activeAgents.get(sessionId) || [];
    agents.push(agent);
    this.activeAgents.set(sessionId, agents);

    try {
      return await this.limiter(() => agent.run(input));
    } finally {
      const remaining = this.activeAgents.get(sessionId)?.filter((a) => a !== agent) || [];
      if (remaining.length === 0) {
        this.activeAgents.delete(sessionId);
      } else {
        this.activeAgents.set(sessionId, remaining);
      }
    }
  }

  cancelSession(sessionId: string): void {
    const agents = this.activeAgents.get(sessionId);
    if (agents) {
      for (const agent of agents) {
        agent.cancel();
      }
    }
  }
}
