export interface ResearchTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  systemPromptAddendum: string;
  synthesisGuidance: string;
  suggestedMaxIterations?: number;
}
