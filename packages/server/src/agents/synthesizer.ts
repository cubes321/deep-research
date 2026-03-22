import { BaseAgent } from './base-agent.js';
import { LMStudioClient } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';
import { writeSectionDefinition, createWriteSectionHandler, citeSourceDefinition, createCiteSourceHandler } from '../tools/synthesis.js';
import type { Source } from '@deep-research/shared';
import type { ToolHandler } from './base-agent.js';

export function createSynthesizerAgent(
  llmClient: LMStudioClient,
  model: string,
  emitter: ResearchEmitter,
  sources: Source[],
  synthesisGuidance?: string,
): BaseAgent {
  const toolHandlers = new Map<string, ToolHandler>();
  toolHandlers.set('write_section', createWriteSectionHandler(emitter));
  toolHandlers.set('cite_source', createCiteSourceHandler(sources));

  return new BaseAgent({
    name: 'synthesizer',
    systemPrompt: `You are a research report synthesizer. Your job is to take gathered research data and produce a comprehensive, well-structured markdown report.

Instructions:
1. Read all the provided research findings carefully
2. Use write_section to output each section of the report (this streams it to the user in real-time)
3. Use cite_source to create inline citations referencing the gathered sources
4. Structure the report as follows:
   - ## Executive Summary (brief overview of findings)
   - ## Key Findings (detailed sections organized by topic)
   - ## Analysis (your synthesis and interpretation)
   - ## Conclusion (summary and key takeaways)
   - ## Sources (list of all sources used)

Write in a clear, professional tone. Use markdown formatting for readability.
Call write_section for each major section. Set is_final=true on the last section.${synthesisGuidance ? `\n\nAdditional report structure guidance:\n${synthesisGuidance}` : ''}`,
    tools: [writeSectionDefinition, citeSourceDefinition],
    toolHandlers,
    llmClient,
    model,
    emitter,
    maxIterations: 15,
  });
}
