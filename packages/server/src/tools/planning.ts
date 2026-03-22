import type { ToolDefinition } from '@deep-research/shared';

export const createPlanDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'create_plan',
    description:
      'Create a structured research plan. Analyze the query and determine the best sequence of research steps to answer it thoroughly.',
    parameters: {
      type: 'object',
      properties: {
        summary: {
          type: 'string',
          description: 'A one-line summary of the research plan.',
        },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              agentType: {
                type: 'string',
                enum: ['web-search', 'doc-analysis', 'code-analysis'],
                description: 'Which agent to use for this step.',
              },
              task: {
                type: 'string',
                description: 'What to search or analyze in this step.',
              },
              reasoning: {
                type: 'string',
                description: 'Why this step is important for answering the question.',
              },
            },
            required: ['agentType', 'task', 'reasoning'],
          },
          description: 'Ordered list of research steps to execute.',
        },
        synthesisGuidance: {
          type: 'string',
          description: 'Instructions for how the final report should be structured and what to emphasize.',
        },
      },
      required: ['summary', 'steps', 'synthesisGuidance'],
    },
  },
};
