import { BaseAgent } from './base-agent.js';
import type { ToolHandler } from './base-agent.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import { createPlanDefinition } from '../tools/planning.js';
import type { ResearchPlan, PlanStep } from '@deep-research/shared';
import type { UploadedFile } from '@deep-research/shared';
import { RESEARCH_TEMPLATES } from '@deep-research/shared';
import { v4 as uuid } from 'uuid';

/**
 * Creates a planner agent that generates a structured research plan.
 * Returns the agent and a `getPlan()` accessor to retrieve the generated plan.
 */
export function createPlannerAgent(params: {
  llmClient: LMStudioClient;
  model: string;
  emitter: ResearchEmitter;
  query: string;
  files?: UploadedFile[];
  templateId?: string;
}): { agent: BaseAgent; getPlan: () => ResearchPlan | null } {
  const { llmClient, model, emitter, query, files, templateId } = params;
  const template = templateId ? RESEARCH_TEMPLATES.find((t) => t.id === templateId) : undefined;

  let generatedPlan: ResearchPlan | null = null;

  const toolHandlers = new Map<string, ToolHandler>();
  toolHandlers.set('create_plan', async (args) => {
    const summary = args.summary as string;
    const rawSteps = args.steps as { agentType: string; task: string; reasoning: string }[];
    const synthesisGuidance = args.synthesisGuidance as string;

    // Assign UUIDs and step numbers
    const steps: PlanStep[] = rawSteps.map((s, i) => ({
      id: uuid(),
      stepNumber: i + 1,
      agentType: s.agentType as PlanStep['agentType'],
      task: s.task,
      reasoning: s.reasoning,
      status: 'pending' as const,
    }));

    generatedPlan = {
      query,
      summary,
      steps,
      synthesisGuidance,
    };

    return { success: true, planSteps: steps.length };
  });

  let systemPrompt = `You are a research planning agent. Your job is to analyze a research question and create a structured plan for how to investigate it.

Available research agents:
- web-search: Searches the web and scrapes pages for information
- doc-analysis: Analyzes uploaded documents (PDFs, DOCX, etc.)
- code-analysis: Reads and analyzes source code

Instructions:
1. Analyze the research question carefully
2. Determine which types of research are needed (web search, doc analysis, code analysis)
3. Create an ordered list of specific research steps
4. Each step should have a clear, focused task description
5. Include reasoning for why each step matters
6. Provide synthesis guidance for how the final report should be structured

Guidelines:
- Be strategic: not every question needs all agent types
- Order steps logically: broader searches first, then deep dives
- Keep steps focused: each step should have a single clear objective
- Aim for 3-6 steps for most queries (fewer for simple questions, more for complex ones)
- Always call the create_plan tool with your plan`;

  if (template) {
    systemPrompt += `\n\n--- TEMPLATE: ${template.name} ---\n${template.systemPromptAddendum}`;
  }

  if (files && files.length > 0) {
    systemPrompt += `\n\nThe user has uploaded files for analysis:\n${files.map((f) => `- ${f.originalName} (${f.mimeType})`).join('\n')}\nMake sure to include doc-analysis steps to examine these files.`;
  }

  const agent = new BaseAgent({
    name: 'planner',
    systemPrompt,
    tools: [createPlanDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
    maxIterations: 3,
  });

  return { agent, getPlan: () => generatedPlan };
}
