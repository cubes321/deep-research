import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';

export class ToolRegistry {
  private tools: Map<string, { definition: ToolDefinition; handler: ToolHandler }> = new Map();

  register(definition: ToolDefinition, handler: ToolHandler): void {
    this.tools.set(definition.function.name, { definition, handler });
  }

  getDefinitions(): ToolDefinition[] {
    return Array.from(this.tools.values()).map((t) => t.definition);
  }

  getHandlers(): Map<string, ToolHandler> {
    const handlers = new Map<string, ToolHandler>();
    for (const [name, { handler }] of this.tools) {
      handlers.set(name, handler);
    }
    return handlers;
  }
}
