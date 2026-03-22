import type { AgentName, ToolDefinition } from '@deep-research/shared';
import { LMStudioClient, type ChatMessage } from '../llm/client.js';
import { ResearchEmitter } from '../websocket/emitter.js';

export type ToolHandler = (args: Record<string, unknown>) => Promise<unknown>;

export interface BaseAgentConfig {
  name: AgentName;
  systemPrompt: string;
  tools: ToolDefinition[];
  toolHandlers: Map<string, ToolHandler>;
  llmClient: LMStudioClient;
  model: string;
  emitter: ResearchEmitter;
  maxIterations?: number;
}

export class BaseAgent {
  readonly name: AgentName;
  protected systemPrompt: string;
  protected tools: ToolDefinition[];
  protected toolHandlers: Map<string, ToolHandler>;
  protected llmClient: LMStudioClient;
  protected model: string;
  protected emitter: ResearchEmitter;
  protected maxIterations: number;
  protected cancelled = false;

  constructor(config: BaseAgentConfig) {
    this.name = config.name;
    this.systemPrompt = config.systemPrompt;
    this.tools = config.tools;
    this.toolHandlers = config.toolHandlers;
    this.llmClient = config.llmClient;
    this.model = config.model;
    this.emitter = config.emitter;
    this.maxIterations = config.maxIterations ?? 20;
  }

  cancel(): void {
    this.cancelled = true;
  }

  /**
   * Generate a human-readable description of a tool call for status display.
   */
  private describeToolCall(toolName: string, args: Record<string, unknown>): string {
    const truncate = (s: string, len = 80) => s.length > len ? s.slice(0, len) + '…' : s;

    switch (toolName) {
      case 'delegate_web_search':
        return `🔍 Web search: ${truncate(String(args.task || ''))}`;
      case 'delegate_doc_analysis':
        return `📄 Analyzing documents: ${truncate(String(args.task || ''))}`;
      case 'delegate_code_analysis':
        return `💻 Analyzing code: ${truncate(String(args.task || ''))}`;
      case 'delegate_synthesis':
        return `📝 Writing report...`;
      case 'search_web':
        return `🔍 Searching: "${truncate(String(args.query || ''), 60)}"`;
      case 'scrape_url':
        return `🌐 Reading: ${truncate(String(args.url || ''), 60)}`;
      case 'parse_document':
        return `📄 Parsing: ${truncate(String(args.path || args.file_path || ''), 60)}`;
      case 'read_files':
        return `📂 Reading files: ${truncate(String(args.paths || args.path || ''), 60)}`;
      case 'list_directory':
        return `📂 Listing: ${truncate(String(args.path || ''), 60)}`;
      case 'write_section':
        return `📝 Writing: ${truncate(String(args.heading || args.title || 'section'), 60)}`;
      case 'create_plan':
        return `📋 Creating research plan...`;
      default:
        // Fallback: show tool name with first string arg
        const firstArg = Object.values(args).find((v) => typeof v === 'string');
        return firstArg
          ? `${toolName}: ${truncate(String(firstArg), 60)}`
          : `Calling ${toolName}...`;
    }
  }

  async run(userMessage: string): Promise<string> {
    const messages: ChatMessage[] = [
      { role: 'system', content: this.systemPrompt },
      { role: 'user', content: userMessage },
    ];

    let iterations = 0;

    while (iterations < this.maxIterations) {
      if (this.cancelled) {
        this.emitter.emitAgentStatus(this.name, 'error', 'Cancelled');
        return '[Cancelled]';
      }

      iterations++;
      this.emitter.emitAgentStatus(
        this.name,
        'thinking',
        iterations === 1 ? 'Analyzing task...' : `Thinking (step ${iterations})...`,
      );

      let response;
      try {
        response = await this.llmClient.chatCompletion({
          model: this.model,
          messages,
          tools: this.tools.length > 0 ? this.tools : undefined,
        });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        this.emitter.emitAgentStatus(this.name, 'error', `LLM error: ${errMsg}`);
        this.emitter.emitError(`Agent ${this.name} LLM error: ${errMsg}`, this.name);
        return `[Error: ${errMsg}]`;
      }

      const choice = response.choices[0];
      if (!choice) {
        this.emitter.emitAgentStatus(this.name, 'error', 'No response from LLM');
        return '[Error: No response from LLM]';
      }

      const assistantMessage = choice.message;
      messages.push(assistantMessage);

      // Check for tool calls
      if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
        for (const toolCall of assistantMessage.tool_calls) {
          if (this.cancelled) break;

          const toolName = toolCall.function.name;
          const handler = this.toolHandlers.get(toolName);

          let result: unknown;
          try {
            const args = JSON.parse(toolCall.function.arguments);

            // Build a descriptive action string from the tool args
            const actionDetail = this.describeToolCall(toolName, args);
            this.emitter.emitAgentStatus(this.name, 'tool-calling', actionDetail);

            if (!handler) {
              throw new Error(`Unknown tool: ${toolName}`);
            }
            result = await handler(args);
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            result = { error: errMsg };
          }

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          });

          this.emitter.incrementToolCalls();
        }
        continue; // Loop back for more LLM processing
      }

      // No tool calls — final response
      this.emitter.emitAgentStatus(this.name, 'complete', 'Finished');
      return assistantMessage.content || '';
    }

    // Max iterations reached
    this.emitter.emitAgentStatus(this.name, 'error', 'Max iterations reached');
    const lastAssistant = messages.filter((m) => m.role === 'assistant').pop();
    return lastAssistant?.content || '[Error: Max iterations reached]';
  }
}
