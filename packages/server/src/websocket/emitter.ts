import type { AgentName, AgentStatus, AgentLogEntry, Source, ServerEvent, ResearchPlan } from '@deep-research/shared';

export type EventSender = (event: ServerEvent) => void;

export class ResearchEmitter {
  private sender: EventSender;
  private sessionId: string;
  private logs: AgentLogEntry[] = [];
  private sources: Source[] = [];
  private startTime: number = 0;
  private toolCallCount: number = 0;
  private activeAgent: AgentName | null = null;
  private delegationsCompleted: number = 0;
  private isSynthesizing: boolean = false;

  constructor(sessionId: string, sender: EventSender) {
    this.sessionId = sessionId;
    this.sender = sender;
  }

  /** Mark the start of research for elapsed time tracking */
  start(): void {
    this.startTime = Date.now();
  }

  /** Increment tool call counter and emit progress */
  incrementToolCalls(): void {
    this.toolCallCount++;
    this.emitProgressUpdate();
  }

  /** Track delegation completions for progress estimation */
  delegationCompleted(): void {
    this.delegationsCompleted++;
    this.emitProgressUpdate();
  }

  /** Mark synthesis phase for progress estimation */
  setSynthesizing(value: boolean): void {
    this.isSynthesizing = value;
    this.emitProgressUpdate();
  }

  emitProgressUpdate(): void {
    // Estimate progress: ~70% for research, ~30% for synthesis
    let estimatedProgress: number;
    let phase: 'planning' | 'researching' | 'synthesizing' | 'complete';

    if (this.isSynthesizing) {
      phase = 'synthesizing';
      estimatedProgress = 75 + Math.min(25, this.toolCallCount * 2);
    } else {
      phase = 'researching';
      // Estimate based on delegations completed (assume ~4 delegations typical)
      const delegationProgress = Math.min(70, (this.delegationsCompleted / 4) * 70);
      estimatedProgress = Math.max(delegationProgress, Math.min(70, this.toolCallCount * 5));
    }

    this.sender({
      type: 'progressUpdate',
      sessionId: this.sessionId,
      elapsedMs: this.startTime ? Date.now() - this.startTime : 0,
      toolCallCount: this.toolCallCount,
      activeAgent: this.activeAgent,
      phase,
      estimatedProgress: Math.min(99, Math.round(estimatedProgress)),
    });
  }

  /** Pre-populate with data from a prior research attempt (for resume) */
  initializeWithPrior(sources: Source[], logs: AgentLogEntry[]): void {
    this.sources = [...sources];
    this.logs = [...logs];
  }

  emitAgentStatus(agentName: AgentName, status: AgentStatus, action: string): void {
    this.logs.push({
      agentName,
      timestamp: new Date().toISOString(),
      action,
    });
    this.activeAgent = status === 'complete' || status === 'error' ? null : agentName;
    this.sender({
      type: 'agentStatusUpdate',
      sessionId: this.sessionId,
      agentName,
      status,
      action,
    });
  }

  emitSourceDiscovered(source: Source): void {
    this.sources.push(source);
    this.sender({
      type: 'sourceDiscovered',
      sessionId: this.sessionId,
      source,
    });
  }

  emitReportChunk(chunk: string, done: boolean): void {
    this.sender({
      type: 'reportChunk',
      sessionId: this.sessionId,
      chunk,
      done,
    });
  }

  emitResearchComplete(report: string): void {
    this.sender({
      type: 'researchComplete',
      sessionId: this.sessionId,
      report,
      sources: this.sources,
      agentLogs: this.logs,
    });
  }

  emitPlanGenerated(plan: ResearchPlan): void {
    this.sender({
      type: 'planGenerated',
      sessionId: this.sessionId,
      plan,
    });
  }

  emitPlanStepStarted(stepId: string): void {
    this.sender({
      type: 'planStepStarted',
      sessionId: this.sessionId,
      stepId,
    });
  }

  emitPlanStepCompleted(stepId: string): void {
    this.sender({
      type: 'planStepCompleted',
      sessionId: this.sessionId,
      stepId,
    });
  }

  emitFollowUpChunk(followUpId: string, chunk: string, done: boolean): void {
    this.sender({
      type: 'followUpChunk',
      sessionId: this.sessionId,
      followUpId,
      chunk,
      done,
    });
  }

  emitFollowUpComplete(followUpId: string, answer: string): void {
    this.sender({
      type: 'followUpComplete',
      sessionId: this.sessionId,
      followUpId,
      answer,
    });
  }

  emitError(message: string, agentName?: AgentName): void {
    this.sender({
      type: 'error',
      sessionId: this.sessionId,
      message,
      agentName,
    });
  }

  getLogs(): AgentLogEntry[] {
    return [...this.logs];
  }

  getSources(): Source[] {
    return [...this.sources];
  }
}
