import type { ToolDefinition } from '@deep-research/shared';

export const delegateWebSearchDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'delegate_web_search',
    description: 'Delegate a web research task to the Web Search agent. The agent will search the web and scrape relevant pages. Returns the agent\'s findings.',
    parameters: {
      type: 'object',
      properties: {
        task: {
          type: 'string',
          description: 'Description of what to search for and what information to gather',
        },
      },
      required: ['task'],
    },
  },
};

export const delegateDocAnalysisDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'delegate_doc_analysis',
    description: 'Delegate a document analysis task to the Document Analyzer agent. The agent will parse and analyze uploaded documents. Returns the agent\'s findings.',
    parameters: {
      type: 'object',
      properties: {
        task: {
          type: 'string',
          description: 'Description of what to analyze in the documents and what to look for',
        },
        file_paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Paths to the uploaded files to analyze',
        },
      },
      required: ['task'],
    },
  },
};

export const delegateCodeAnalysisDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'delegate_code_analysis',
    description: 'Delegate a code analysis task to the Code Analyzer agent. The agent will read and analyze source code. Returns the agent\'s findings.',
    parameters: {
      type: 'object',
      properties: {
        task: {
          type: 'string',
          description: 'Description of what to analyze in the code and what to look for',
        },
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Paths to source files or directories to analyze',
        },
      },
      required: ['task'],
    },
  },
};

export const delegateSynthesisDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'delegate_synthesis',
    description: 'Delegate report writing to the Synthesizer agent. Provide all gathered research data. The agent will produce a comprehensive, well-structured report with citations.',
    parameters: {
      type: 'object',
      properties: {
        research_data: {
          type: 'string',
          description: 'All gathered research findings, organized by source, for the synthesizer to compile into a report',
        },
        original_question: {
          type: 'string',
          description: 'The original research question being answered',
        },
      },
      required: ['research_data', 'original_question'],
    },
  },
};
