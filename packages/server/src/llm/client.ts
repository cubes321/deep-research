import type { ToolDefinition } from '@deep-research/shared';
import { serverConfig } from '../config.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: {
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }[];
  tool_call_id?: string;
}

export interface ChatCompletionResponse {
  id: string;
  choices: {
    index: number;
    message: ChatMessage;
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ModelInfo {
  id: string;
  name: string;
}

// Simple semaphore to serialize LLM calls (LM Studio handles one at a time)
class Semaphore {
  private queue: (() => void)[] = [];
  private active = 0;

  constructor(private concurrency: number) {}

  async acquire(): Promise<void> {
    if (this.active < this.concurrency) {
      this.active++;
      return;
    }
    return new Promise<void>((resolve) => {
      this.queue.push(() => {
        this.active++;
        resolve();
      });
    });
  }

  release(): void {
    this.active--;
    const next = this.queue.shift();
    if (next) next();
  }
}

export class LMStudioClient {
  private baseUrl: string;
  private apiKey: string;
  private timeout: number;
  private semaphore = new Semaphore(1);

  constructor(baseUrl?: string, apiKey?: string, timeout?: number) {
    this.baseUrl = baseUrl || serverConfig.lmStudioUrl;
    this.apiKey = apiKey || serverConfig.llmApiKey;
    this.timeout = timeout || serverConfig.llmTimeout;
  }

  private get headers(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) {
      h['Authorization'] = `Bearer ${this.apiKey}`;
    }
    return h;
  }

  async listModels(): Promise<ModelInfo[]> {
    const response = await fetch(`${this.baseUrl}/v1/models`, {
      headers: this.headers,
    });
    if (!response.ok) throw new Error(`LLM API error: ${response.status}`);
    const data = (await response.json()) as { data: { id: string }[] };
    return data.data.map((m) => ({ id: m.id, name: m.id }));
  }

  async chatCompletion(params: {
    model: string;
    messages: ChatMessage[];
    tools?: ToolDefinition[];
    temperature?: number;
    max_tokens?: number;
  }): Promise<ChatCompletionResponse> {
    await this.semaphore.acquire();
    try {
      const body: Record<string, unknown> = {
        model: params.model,
        messages: params.messages,
        temperature: params.temperature ?? 0.3,
        max_tokens: params.max_tokens ?? 4096,
      };

      if (params.tools && params.tools.length > 0) {
        body.tools = params.tools;
        body.tool_choice = 'auto';
      }

      const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeout),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`LLM API error ${response.status}: ${text}`);
      }

      return (await response.json()) as ChatCompletionResponse;
    } finally {
      this.semaphore.release();
    }
  }
}
