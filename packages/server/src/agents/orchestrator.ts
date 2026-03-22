import { BaseAgent } from './base-agent.js';
import { AgentPool } from './agent-pool.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import {
  delegateWebSearchDefinition,
  delegateDocAnalysisDefinition,
  delegateCodeAnalysisDefinition,
  delegateSynthesisDefinition,
} from '../tools/delegation.js';
import { createWebSearchAgent } from './web-search.js';
import { createDocAnalyzerAgent } from './doc-analyzer.js';
import { createCodeAnalyzerAgent } from './code-analyzer.js';
import { createSynthesizerAgent } from './synthesizer.js';
import type { ToolHandler } from './base-agent.js';
import type { UploadedFile, Source, AgentLogEntry, ResearchTemplate, FollowUpEntry, ResearchPlan } from '@deep-research/shared';
import { RESEARCH_TEMPLATES } from '@deep-research/shared';

export interface PriorFindings {
  sources: Source[];
  partialReport: string | null;
  agentLogs: AgentLogEntry[];
}

export function createOrchestratorAgent(params: {
  llmClient: LMStudioClient;
  model: string;
  emitter: ResearchEmitter;
  agentPool: AgentPool;
  sessionId: string;
  searchProvider?: string;
  files?: UploadedFile[];
  priorFindings?: PriorFindings;
  templateId?: string;
  plan?: ResearchPlan;
}): BaseAgent {
  const { llmClient, model, emitter, agentPool, sessionId, searchProvider, files, priorFindings, templateId, plan } = params;
  const template = templateId ? RESEARCH_TEMPLATES.find((t) => t.id === templateId) : undefined;
  const toolHandlers = new Map<string, ToolHandler>();

  // Track which plan steps have been matched (to handle them in order)
  const matchedStepIds = new Set<string>();

  /**
   * Match a delegation's agent type to the next unmatched plan step.
   * Uses agent type first, then falls back to task text similarity.
   */
  function matchPlanStep(agentType: string): string | null {
    if (!plan) return null;
    const typeMap: Record<string, string> = {
      'delegate_web_search': 'web-search',
      'delegate_doc_analysis': 'doc-analysis',
      'delegate_code_analysis': 'code-analysis',
    };
    const planAgentType = typeMap[agentType];
    if (!planAgentType) return null;
    // Find the first unmatched step of this type
    const step = plan.steps.find((s) => s.agentType === planAgentType && !matchedStepIds.has(s.id));
    if (step) {
      matchedStepIds.add(step.id);
      return step.id;
    }
    return null;
  }

  // Delegate web search
  toolHandlers.set('delegate_web_search', async (args) => {
    const task = args.task as string;
    const stepId = matchPlanStep('delegate_web_search');
    if (stepId) emitter.emitPlanStepStarted(stepId);
    emitter.emitAgentStatus('web-search', 'thinking', `Starting: ${task.slice(0, 80)}`);
    const agent = createWebSearchAgent(llmClient, model, emitter, searchProvider);
    const result = await agentPool.submit(agent, task, sessionId);
    emitter.delegationCompleted();
    if (stepId) emitter.emitPlanStepCompleted(stepId);
    return { findings: result };
  });

  // Delegate doc analysis
  toolHandlers.set('delegate_doc_analysis', async (args) => {
    const task = args.task as string;
    const filePaths = (args.file_paths as string[]) || files?.map((f) => f.path) || [];
    const stepId = matchPlanStep('delegate_doc_analysis');
    if (stepId) emitter.emitPlanStepStarted(stepId);
    emitter.emitAgentStatus('doc-analyzer', 'thinking', `Starting: ${task.slice(0, 80)}`);
    const agent = createDocAnalyzerAgent(llmClient, model, emitter);
    const taskWithFiles = filePaths.length > 0
      ? `${task}\n\nFiles to analyze:\n${filePaths.join('\n')}`
      : task;
    const result = await agentPool.submit(agent, taskWithFiles, sessionId);
    emitter.delegationCompleted();
    if (stepId) emitter.emitPlanStepCompleted(stepId);
    return { findings: result };
  });

  // Delegate code analysis
  toolHandlers.set('delegate_code_analysis', async (args) => {
    const task = args.task as string;
    const paths = (args.paths as string[]) || [];
    const stepId = matchPlanStep('delegate_code_analysis');
    if (stepId) emitter.emitPlanStepStarted(stepId);
    emitter.emitAgentStatus('code-analyzer', 'thinking', `Starting: ${task.slice(0, 80)}`);
    const agent = createCodeAnalyzerAgent(llmClient, model, emitter);
    const taskWithPaths = paths.length > 0
      ? `${task}\n\nPaths to analyze:\n${paths.join('\n')}`
      : task;
    const result = await agentPool.submit(agent, taskWithPaths, sessionId);
    emitter.delegationCompleted();
    if (stepId) emitter.emitPlanStepCompleted(stepId);
    return { findings: result };
  });

  // Delegate synthesis
  toolHandlers.set('delegate_synthesis', async (args) => {
    const researchData = args.research_data as string;
    const originalQuestion = args.original_question as string;
    emitter.emitAgentStatus('synthesizer', 'thinking', 'Synthesizing report...');
    emitter.setSynthesizing(true);
    const sources = emitter.getSources();
    const agent = createSynthesizerAgent(llmClient, model, emitter, sources, template?.synthesisGuidance);
    let prompt = `Original research question: ${originalQuestion}\n\nGathered research data:\n${researchData}\n\nAvailable sources (${sources.length} total):\n${sources.map((s, i) => `[${i + 1}] ${s.title} - ${s.location}`).join('\n')}\n\nPlease synthesize this into a comprehensive research report.`;
    if (template?.synthesisGuidance) {
      prompt += `\n\nReport structure guidance:\n${template.synthesisGuidance}`;
    }
    const result = await agentPool.submit(agent, prompt, sessionId);
    return { report: result };
  });

  // Build system prompt with context about available files
  let systemPrompt = `You are a research orchestrator. Your job is to coordinate a team of specialist agents to thoroughly research a topic and produce a comprehensive report.

Available specialist agents:
- delegate_web_search: Searches the web and scrapes pages for information
- delegate_doc_analysis: Analyzes uploaded documents (PDFs, DOCX, etc.)
- delegate_code_analysis: Reads and analyzes source code
- delegate_synthesis: Compiles all findings into a polished research report

Instructions:
1. Analyze the research question to determine what sub-tasks are needed
2. Delegate to the appropriate specialist agents to gather information
3. You may delegate multiple tasks to the same agent type if needed
4. Once you have sufficient information, delegate to synthesis with ALL gathered findings
5. IMPORTANT: Always delegate to synthesis as the final step — pass all findings as research_data

Be strategic about which agents to use. Not every research task needs all agents.`;

  if (template) {
    systemPrompt += `\n\n--- RESEARCH TEMPLATE: ${template.name} ---\n${template.systemPromptAddendum}`;
  }

  if (files && files.length > 0) {
    systemPrompt += `\n\nUploaded files available for analysis:\n${files.map((f) => `- ${f.originalName} (${f.mimeType}, ${f.path})`).join('\n')}`;
  }

  if (priorFindings) {
    systemPrompt += `\n\n--- RESUMING PRIOR RESEARCH ---
This research was previously attempted but did not complete. Here is what was gathered so far:`;

    if (priorFindings.sources.length > 0) {
      systemPrompt += `\n\nPreviously discovered sources (${priorFindings.sources.length}):
${priorFindings.sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.location} (${s.type})`).join('\n')}`;
    }

    if (priorFindings.partialReport) {
      systemPrompt += `\n\nPartial report from previous attempt:\n${priorFindings.partialReport.slice(0, 3000)}`;
    }

    // Summarize which agents ran
    const agentsThatRan = new Set(priorFindings.agentLogs.map((l) => l.agentName));
    if (agentsThatRan.size > 0) {
      systemPrompt += `\n\nAgents that ran previously: ${[...agentsThatRan].join(', ')}`;
    }

    systemPrompt += `\n\nUse this prior context to avoid repeating work. Focus on what is still missing and delegate accordingly. You MUST still delegate to synthesis as the final step.`;
  }

  if (plan) {
    const planSteps = plan.steps
      .map((s) => `${s.stepNumber}. [${s.agentType}] ${s.task}`)
      .join('\n');
    systemPrompt += `\n\n--- APPROVED RESEARCH PLAN ---
The user has reviewed and approved the following research plan. Execute it step by step.

Plan summary: ${plan.summary}

Steps:
${planSteps}

Synthesis guidance: ${plan.synthesisGuidance}

Execute each step in order by delegating to the appropriate agent. After all steps are complete, delegate to synthesis with ALL gathered findings. Do NOT skip any steps unless the information was already gathered in a previous step.`;
  }

  return new BaseAgent({
    name: 'orchestrator',
    systemPrompt,
    tools: [
      delegateWebSearchDefinition,
      delegateDocAnalysisDefinition,
      delegateCodeAnalysisDefinition,
      delegateSynthesisDefinition,
    ],
    toolHandlers,
    llmClient,
    model,
    emitter,
    maxIterations: template?.suggestedMaxIterations ?? 10,
  });
}

/**
 * Compress a report into a shorter context summary for follow-up questions.
 * Extracts all headings + first ~2000 chars of body text.
 */
function compressReport(report: string): string {
  const lines = report.split('\n');
  const headings = lines.filter((l) => l.startsWith('#')).join('\n');
  const body = report.slice(0, 2000);
  return `Report headings:\n${headings}\n\nReport excerpt:\n${body}`;
}

/**
 * Creates a lightweight orchestrator for follow-up questions.
 * Uses compressed context from the original research instead of the full report.
 */
export function createFollowUpAgent(params: {
  llmClient: LMStudioClient;
  model: string;
  emitter: ResearchEmitter;
  agentPool: AgentPool;
  sessionId: string;
  originalQuery: string;
  report: string;
  sources: Source[];
  searchProvider?: string;
  templateId?: string;
}): BaseAgent {
  const { llmClient, model, emitter, agentPool, sessionId, originalQuery, report, sources, searchProvider, templateId } = params;
  const template = templateId ? RESEARCH_TEMPLATES.find((t) => t.id === templateId) : undefined;

  const toolHandlers = new Map<string, ToolHandler>();

  // Follow-up can still do web searches if needed
  toolHandlers.set('delegate_web_search', async (args) => {
    const task = args.task as string;
    emitter.emitAgentStatus('web-search', 'thinking', `Follow-up search: ${task.slice(0, 80)}`);
    const agent = createWebSearchAgent(llmClient, model, emitter, searchProvider);
    const result = await agentPool.submit(agent, task, sessionId);
    return { findings: result };
  });

  const compressedReport = compressReport(report);
  const compactSources = sources.map((s) => `${s.title} — ${s.location}`).join('\n');

  let systemPrompt = `You are a research follow-up assistant. The user has completed a research session and is asking a follow-up question.

Your job is to answer the follow-up question using:
1. The context from the original research (provided below)
2. Additional web searches if needed (use delegate_web_search)
3. Your own knowledge

Original research question: ${originalQuery}

${compressedReport}

Sources from original research (${sources.length}):
${compactSources}

Instructions:
- Answer the follow-up question directly and thoroughly
- Reference existing sources when relevant using [Source Title](URL) format
- If the question requires information not in the original research, use delegate_web_search
- Write your response in well-formatted markdown
- Do NOT repeat the full original report — focus on the new question`;

  if (template?.synthesisGuidance) {
    systemPrompt += `\n\nOriginal report style guidance:\n${template.synthesisGuidance}`;
  }

  return new BaseAgent({
    name: 'orchestrator',
    systemPrompt,
    tools: [delegateWebSearchDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
    maxIterations: 5,
  });
}
