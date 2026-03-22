import type { ResearchTemplate } from './types/template.js';

export const RESEARCH_TEMPLATES: ResearchTemplate[] = [
  {
    id: 'general-deep-dive',
    name: 'Deep Dive',
    description: 'Comprehensive research with structured analysis',
    icon: 'Search',
    systemPromptAddendum: `Conduct thorough, broad research on this topic. Search from multiple angles and perspectives.
Gather information from diverse sources — news, technical docs, expert opinions, data.
Ensure balanced coverage: don't focus too narrowly on one aspect.
Aim for depth: follow up on interesting leads with additional searches.`,
    synthesisGuidance: `Structure the report with clear sections:
1. Introduction — brief overview and why this topic matters
2. Key Findings — the most important discoveries, organized by theme
3. Analysis — deeper examination of patterns, implications, and connections
4. Conclusion — summary of findings and potential next steps
Use headings and subheadings. Include specific data, quotes, and examples.`,
  },
  {
    id: 'competitive-analysis',
    name: 'Competitive Analysis',
    description: 'Compare products, tools, or approaches',
    icon: 'BarChart3',
    systemPromptAddendum: `This is a competitive analysis. Your goal is to compare multiple options fairly and thoroughly.
For each competitor/alternative:
- Search for official documentation, pricing, features
- Search for user reviews and expert comparisons
- Search for strengths, weaknesses, and common complaints
Gather concrete data points (pricing tiers, performance benchmarks, feature lists) wherever possible.`,
    synthesisGuidance: `Structure the report as a competitive analysis:
1. Overview — brief description of each option being compared
2. Feature Comparison — use a markdown table comparing key features across all options
3. Strengths & Weaknesses — for each option, list specific strengths and weaknesses
4. Pricing — compare pricing models and value propositions
5. Use Cases — which option is best for which scenarios
6. Recommendation — provide a clear recommendation with reasoning
Use comparison tables wherever possible. Be specific and data-driven.`,
    suggestedMaxIterations: 25,
  },
  {
    id: 'literature-review',
    name: 'Literature Review',
    description: 'Academic-style review of research and evidence',
    icon: 'BookOpen',
    systemPromptAddendum: `This is an academic-style literature review. Focus on finding authoritative sources:
- Search for research papers, studies, and academic publications
- Search for expert analyses and meta-analyses
- Look for consensus views and areas of disagreement
- Identify methodology differences between studies
- Note the recency and quality of sources
Prioritize peer-reviewed and expert sources over casual articles.`,
    synthesisGuidance: `Structure the report as an academic literature review:
1. Introduction — frame the research question and scope
2. Methodology — briefly describe how sources were gathered and evaluated
3. Thematic Analysis — organize findings by theme, not by source
4. Consensus & Disagreements — where do experts agree? Where do they disagree?
5. Gaps in the Literature — what questions remain unanswered?
6. Conclusion — synthesize the overall state of knowledge
Use proper citations throughout. Note study methodologies and sample sizes when relevant.`,
    suggestedMaxIterations: 25,
  },
  {
    id: 'how-to-tutorial',
    name: 'How-To Guide',
    description: 'Step-by-step tutorial with practical instructions',
    icon: 'GraduationCap',
    systemPromptAddendum: `This is a practical how-to guide. Focus on finding actionable information:
- Search for official documentation and getting-started guides
- Search for step-by-step tutorials and walkthroughs
- Search for best practices and common pitfalls to avoid
- Search for code examples, configuration samples, and templates
- Look for troubleshooting guides and FAQ sections
Prioritize practical, up-to-date instructions over theoretical explanations.`,
    synthesisGuidance: `Structure the report as a practical how-to guide:
1. Overview — what you'll learn and what you'll need (prerequisites)
2. Step-by-Step Instructions — numbered steps with clear, actionable instructions
3. Code Examples — include code blocks with syntax highlighting where relevant
4. Best Practices — tips for doing it well
5. Common Pitfalls — mistakes to avoid and how to fix them
6. Troubleshooting — solutions to common problems
7. Next Steps — where to go from here for further learning
Use numbered lists for steps. Include code blocks. Keep language clear and direct.`,
  },
];
