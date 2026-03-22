import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { ClientEvent, ServerEvent, FollowUpEntry } from '@deep-research/shared';
import { v4 as uuid } from 'uuid';
import { ResearchEmitter } from './emitter.js';
import { LMStudioClient } from '../llm/client.js';
import { AgentPool } from '../agents/agent-pool.js';
import { createOrchestratorAgent, createFollowUpAgent } from '../agents/orchestrator.js';
import { createPlannerAgent } from '../agents/planner.js';
import type { ResearchPlan } from '@deep-research/shared';
import { getSession, updateSession } from '../db/repository.js';
import { serverConfig } from '../config.js';

const agentPool = new AgentPool(serverConfig.agentConcurrency);
const llmClient = new LMStudioClient();

// Track active sessions for cancellation and client ownership
const activeSessions = new Map<string, { cancel: () => void }>();
const clientSessions = new Map<WebSocket, Set<string>>();

// Pending plans awaiting user approval
const pendingPlans = new Map<string, {
  plan: ResearchPlan;
  model: string;
  searchProvider: string;
  files: import('@deep-research/shared').UploadedFile[];
  templateId?: string;
}>();

export function setupWebSocket(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    clientSessions.set(ws, new Set());

    ws.on('message', (data) => {
      try {
        const event = JSON.parse(data.toString()) as ClientEvent;
        handleClientEvent(ws, event);
      } catch (err) {
        console.error('Invalid WebSocket message:', err);
        sendEvent(ws, {
          type: 'error',
          sessionId: '',
          message: 'Invalid message format',
        });
      }
    });

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
      // Cancel any active sessions owned by this client
      const sessions = clientSessions.get(ws);
      if (sessions) {
        for (const sessionId of sessions) {
          const session = activeSessions.get(sessionId);
          if (session) {
            console.log(`Cancelling orphaned session ${sessionId} (client disconnected)`);
            session.cancel();
            agentPool.cancelSession(sessionId);
            updateSession(sessionId, { status: 'cancelled' });
            activeSessions.delete(sessionId);
          }
        }
        clientSessions.delete(ws);
      }
    });
  });

  return wss;
}

function sendEvent(ws: WebSocket, event: ServerEvent): void {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(event));
    } catch (err) {
      console.error('Failed to send WebSocket event:', err);
    }
  }
}

function handleClientEvent(ws: WebSocket, event: ClientEvent): void {
  switch (event.type) {
    case 'startResearch':
      handleStartResearch(ws, event);
      break;
    case 'cancelResearch':
      handleCancelResearch(event.sessionId);
      break;
    case 'resumeResearch':
      handleResumeResearch(ws, event);
      break;
    case 'followUpResearch':
      handleFollowUpResearch(ws, event);
      break;
    case 'approvePlan':
      handleApprovePlan(ws, event);
      break;
    case 'rejectPlan':
      handleRejectPlan(event.sessionId);
      break;
  }
}

async function handleStartResearch(
  ws: WebSocket,
  event: Extract<ClientEvent, { type: 'startResearch' }>,
): Promise<void> {
  const { sessionId, query, model, config, files } = event;

  // Verify session exists
  const session = getSession(sessionId);
  if (!session) {
    sendEvent(ws, { type: 'error', sessionId, message: 'Session not found' });
    return;
  }

  // Link uploaded files to the session if provided
  if (files && files.length > 0) {
    updateSession(sessionId, { files });
  }

  // Re-fetch session to get updated files
  const updatedSession = getSession(sessionId)!;
  const searchProvider = config?.searchProvider || serverConfig.searchProvider;
  const templateId = config?.templateId;

  // Phase 1: Run the planner agent to generate a research plan
  updateSession(sessionId, { status: 'planning' });

  const emitter = new ResearchEmitter(sessionId, (evt) => sendEvent(ws, evt));
  emitter.start();
  emitter.emitAgentStatus('planner', 'thinking', 'Creating research plan...');

  const { agent: plannerAgent, getPlan } = createPlannerAgent({
    llmClient,
    model,
    emitter,
    query,
    files: updatedSession.files,
    templateId,
  });

  // Track planner for cancellation
  activeSessions.set(sessionId, { cancel: () => plannerAgent.cancel() });
  clientSessions.get(ws)?.add(sessionId);

  // Run planner (non-blocking)
  (async () => {
    try {
      await plannerAgent.run(query);
      const plan = getPlan();

      if (!plan) {
        throw new Error('Planner failed to generate a plan');
      }

      // Persist plan and set status to awaiting_approval
      updateSession(sessionId, { status: 'awaiting_approval', plan });
      emitter.emitAgentStatus('planner', 'complete', 'Plan ready for review');
      emitter.emitPlanGenerated(plan);

      // Store metadata for when the user approves
      pendingPlans.set(sessionId, {
        plan,
        model,
        searchProvider,
        files: updatedSession.files,
        templateId,
      });

      activeSessions.delete(sessionId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      updateSession(sessionId, { status: 'failed' });
      emitter.emitError(message, 'planner');
      activeSessions.delete(sessionId);
      for (const [, sessions] of clientSessions) {
        sessions.delete(sessionId);
      }
    }
  })();
}

async function runResearch(
  sessionId: string,
  orchestrator: ReturnType<typeof createOrchestratorAgent>,
  query: string,
  emitter: ResearchEmitter,
): Promise<void> {
  try {
    emitter.emitAgentStatus('orchestrator', 'thinking', 'Analyzing research question...');
    const result = await orchestrator.run(query);

    // Collect final state
    const sources = emitter.getSources();
    const logs = emitter.getLogs();

    // Persist to database
    updateSession(sessionId, {
      status: 'completed',
      report: result,
      sources,
      agentLogs: logs,
    });

    emitter.emitResearchComplete(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // Persist partial state so resume can pick up where we left off
    updateSession(sessionId, {
      status: 'failed',
      sources: emitter.getSources(),
      agentLogs: emitter.getLogs(),
    });
    emitter.emitError(message);
  } finally {
    activeSessions.delete(sessionId);
    // Clean up client tracking (find the client that owns this session)
    for (const [, sessions] of clientSessions) {
      sessions.delete(sessionId);
    }
  }
}

async function handleResumeResearch(
  ws: WebSocket,
  event: Extract<ClientEvent, { type: 'resumeResearch' }>,
): Promise<void> {
  const { sessionId, model } = event;

  const session = getSession(sessionId);
  if (!session) {
    sendEvent(ws, { type: 'error', sessionId, message: 'Session not found' });
    return;
  }

  // Prevent concurrent resume of the same session
  if (activeSessions.has(sessionId)) {
    sendEvent(ws, {
      type: 'error',
      sessionId,
      message: 'This session is already running.',
    });
    return;
  }

  // Only allow resuming failed or cancelled sessions
  if (session.status !== 'failed' && session.status !== 'cancelled') {
    sendEvent(ws, {
      type: 'error',
      sessionId,
      message: `Cannot resume a session with status "${session.status}". Only failed or cancelled sessions can be resumed.`,
    });
    return;
  }

  // Update session status
  updateSession(sessionId, { status: 'running' });

  // Create emitter pre-populated with prior data
  const emitter = new ResearchEmitter(sessionId, (evt) => sendEvent(ws, evt));
  emitter.initializeWithPrior(session.sources, session.agentLogs);
  emitter.start();

  // Create orchestrator with prior findings
  const orchestrator = createOrchestratorAgent({
    llmClient,
    model,
    emitter,
    agentPool,
    sessionId,
    searchProvider: serverConfig.searchProvider,
    files: session.files,
    priorFindings: {
      sources: session.sources,
      partialReport: session.report,
      agentLogs: session.agentLogs,
    },
    plan: (session.plan as ResearchPlan) || undefined,
  });

  // Track for cancellation and client ownership
  activeSessions.set(sessionId, { cancel: () => orchestrator.cancel() });
  clientSessions.get(ws)?.add(sessionId);

  // Run research (non-blocking)
  runResearch(sessionId, orchestrator, session.query, emitter).catch((err) => {
    console.error('Resume research error:', err);
    emitter.emitError(err instanceof Error ? err.message : String(err));
  });
}

async function handleApprovePlan(
  ws: WebSocket,
  event: Extract<ClientEvent, { type: 'approvePlan' }>,
): Promise<void> {
  const { sessionId, plan: approvedPlan, model } = event;

  const session = getSession(sessionId);
  if (!session) {
    sendEvent(ws, { type: 'error', sessionId, message: 'Session not found' });
    return;
  }

  if (session.status !== 'awaiting_approval') {
    sendEvent(ws, {
      type: 'error',
      sessionId,
      message: `Cannot approve plan for session with status "${session.status}".`,
    });
    return;
  }

  // Get stored metadata (or use defaults)
  const metadata = pendingPlans.get(sessionId);
  pendingPlans.delete(sessionId);

  // Persist the (potentially edited) plan and start running
  updateSession(sessionId, { status: 'running', plan: approvedPlan });

  const emitter = new ResearchEmitter(sessionId, (evt) => sendEvent(ws, evt));
  emitter.start();

  // Create orchestrator with the approved plan
  const orchestrator = createOrchestratorAgent({
    llmClient,
    model,
    emitter,
    agentPool,
    sessionId,
    searchProvider: metadata?.searchProvider || serverConfig.searchProvider,
    files: metadata?.files || session.files,
    templateId: metadata?.templateId,
    plan: approvedPlan,
  });

  // Track for cancellation and client ownership
  activeSessions.set(sessionId, { cancel: () => orchestrator.cancel() });
  clientSessions.get(ws)?.add(sessionId);

  // Run research (non-blocking)
  runResearch(sessionId, orchestrator, session.query, emitter).catch((err) => {
    console.error('Research error:', err);
    emitter.emitError(err instanceof Error ? err.message : String(err));
  });
}

function handleRejectPlan(sessionId: string): void {
  pendingPlans.delete(sessionId);
  updateSession(sessionId, { status: 'cancelled' });
  activeSessions.delete(sessionId);
  for (const [, sessions] of clientSessions) {
    sessions.delete(sessionId);
  }
}

async function handleFollowUpResearch(
  ws: WebSocket,
  event: Extract<ClientEvent, { type: 'followUpResearch' }>,
): Promise<void> {
  const { sessionId, question, model } = event;

  const session = getSession(sessionId);
  if (!session) {
    sendEvent(ws, { type: 'error', sessionId, message: 'Session not found' });
    return;
  }

  if (session.status !== 'completed') {
    sendEvent(ws, {
      type: 'error',
      sessionId,
      message: `Follow-up questions are only available for completed research sessions.`,
    });
    return;
  }

  if (!session.report) {
    sendEvent(ws, { type: 'error', sessionId, message: 'No report to follow up on.' });
    return;
  }

  const followUpId = uuid();

  // Create emitter for follow-up (lightweight — we only need the follow-up chunk methods)
  const emitter = new ResearchEmitter(sessionId, (evt) => sendEvent(ws, evt));

  // Create follow-up agent
  const agent = createFollowUpAgent({
    llmClient,
    model,
    emitter,
    agentPool,
    sessionId,
    originalQuery: session.query,
    report: session.report,
    sources: session.sources,
    searchProvider: serverConfig.searchProvider,
    templateId: session.config.templateId,
  });

  // Track for cancellation
  activeSessions.set(`followup-${sessionId}`, { cancel: () => agent.cancel() });
  clientSessions.get(ws)?.add(`followup-${sessionId}`);

  // Run follow-up (non-blocking)
  (async () => {
    try {
      emitter.emitAgentStatus('orchestrator', 'thinking', `Follow-up: ${question.slice(0, 80)}`);
      const answer = await agent.run(question);

      // Append follow-up to the report
      const followUpSection = `\n\n---\n\n## Follow-Up: ${question}\n\n${answer}`;
      const updatedReport = session.report + followUpSection;

      // Create follow-up entry
      const followUpEntry: FollowUpEntry = {
        id: followUpId,
        question,
        answer,
        timestamp: new Date().toISOString(),
      };

      // Persist to database
      const existingFollowUps = session.followUps || [];
      updateSession(sessionId, {
        report: updatedReport,
        followUps: [...existingFollowUps, followUpEntry],
      });

      emitter.emitFollowUpComplete(followUpId, answer);
      emitter.emitAgentStatus('orchestrator', 'complete', 'Follow-up answered');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      emitter.emitError(message);
    } finally {
      activeSessions.delete(`followup-${sessionId}`);
      for (const [, sessions] of clientSessions) {
        sessions.delete(`followup-${sessionId}`);
      }
    }
  })();
}

function handleCancelResearch(sessionId: string): void {
  const session = activeSessions.get(sessionId);
  if (session) {
    session.cancel();
    agentPool.cancelSession(sessionId);
    updateSession(sessionId, { status: 'cancelled' });
    activeSessions.delete(sessionId);
  }
}
