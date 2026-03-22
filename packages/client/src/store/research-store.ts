import { create } from 'zustand';
import type { ResearchSession, AgentName, AgentStatus, AgentLogEntry, Source, FollowUpEntry, ResearchPlan } from '@deep-research/shared';
import { AGENT_NAMES } from '@deep-research/shared';

interface AgentState {
  status: AgentStatus;
  action: string;
}

function defaultAgentStatuses(): Record<AgentName, AgentState> {
  const result = {} as Record<AgentName, AgentState>;
  for (const name of AGENT_NAMES) {
    result[name] = { status: 'idle', action: '' };
  }
  return result;
}

interface ResearchStore {
  // Session list
  sessions: ResearchSession[];
  currentSessionId: string | null;

  // Current research state
  agentStatuses: Record<AgentName, AgentState>;
  agentLogs: AgentLogEntry[];
  sources: Source[];
  report: string;
  streaming: boolean;

  // Models
  models: { id: string; name: string }[];
  selectedModel: string;
  modelsLoading: boolean;

  // Uploaded files
  uploadedFiles: { id: string; originalName: string; mimeType: string; path: string; size: number }[];

  // Template
  selectedTemplateId: string | null;

  // Follow-ups
  followUps: FollowUpEntry[];
  followUpStreaming: boolean;
  currentFollowUpId: string | null;

  // Plan
  plan: ResearchPlan | null;
  sessionStatus: string | null;

  // Progress tracking
  progress: {
    elapsedMs: number;
    toolCallCount: number;
    activeAgent: AgentName | null;
    phase: 'planning' | 'researching' | 'synthesizing' | 'complete';
    estimatedProgress: number;
  };

  // Actions
  setSessions: (sessions: ResearchSession[]) => void;
  selectSession: (id: string) => void;
  setCurrentSession: (session: ResearchSession) => void;
  resetCurrentResearch: () => void;

  updateAgentStatus: (agentName: AgentName, status: AgentStatus, action: string) => void;
  addAgentLog: (log: AgentLogEntry) => void;
  addSource: (source: Source) => void;
  appendReport: (chunk: string) => void;
  setReport: (report: string) => void;
  setStreaming: (streaming: boolean) => void;

  setModels: (models: { id: string; name: string }[]) => void;
  setSelectedModel: (model: string) => void;
  setModelsLoading: (loading: boolean) => void;

  addUploadedFiles: (files: { id: string; originalName: string; mimeType: string; path: string; size: number }[]) => void;
  removeUploadedFile: (id: string) => void;
  clearUploadedFiles: () => void;

  updateProgress: (progress: ResearchStore['progress']) => void;

  setSelectedTemplateId: (id: string | null) => void;

  setFollowUpStreaming: (streaming: boolean) => void;
  setCurrentFollowUpId: (id: string | null) => void;
  addFollowUp: (entry: FollowUpEntry) => void;
  setFollowUps: (entries: FollowUpEntry[]) => void;

  setPlan: (plan: ResearchPlan | null) => void;
  setSessionStatus: (status: string | null) => void;
  updatePlanStepStatus: (stepId: string, status: 'pending' | 'running' | 'completed') => void;
}

export const useResearchStore = create<ResearchStore>((set) => ({
  sessions: [],
  currentSessionId: null,
  agentStatuses: defaultAgentStatuses(),
  agentLogs: [],
  sources: [],
  report: '',
  streaming: false,
  models: [],
  selectedModel: '',
  modelsLoading: false,
  uploadedFiles: [],
  selectedTemplateId: null,
  followUps: [],
  followUpStreaming: false,
  currentFollowUpId: null,
  plan: null,
  sessionStatus: null,
  progress: {
    elapsedMs: 0,
    toolCallCount: 0,
    activeAgent: null,
    phase: 'researching' as const,
    estimatedProgress: 0,
  },

  setSessions: (sessions) => set({ sessions }),
  selectSession: (id) => set({ currentSessionId: id }),
  setCurrentSession: (session) =>
    set({
      currentSessionId: session.id,
      report: session.report || '',
      sources: session.sources,
      agentLogs: session.agentLogs,
      followUps: session.followUps || [],
      plan: session.plan || null,
      sessionStatus: session.status,
      streaming: false,
      followUpStreaming: false,
    }),
  resetCurrentResearch: () =>
    set({
      currentSessionId: null,
      agentStatuses: defaultAgentStatuses(),
      agentLogs: [],
      sources: [],
      report: '',
      streaming: false,
      uploadedFiles: [],
      followUps: [],
      followUpStreaming: false,
      currentFollowUpId: null,
      plan: null,
      sessionStatus: null,
      progress: { elapsedMs: 0, toolCallCount: 0, activeAgent: null, phase: 'researching' as const, estimatedProgress: 0 },
    }),

  updateAgentStatus: (agentName, status, action) =>
    set((state) => ({
      agentStatuses: {
        ...state.agentStatuses,
        [agentName]: { status, action },
      },
    })),
  addAgentLog: (log) =>
    set((state) => ({ agentLogs: [...state.agentLogs, log] })),
  addSource: (source) =>
    set((state) => ({ sources: [...state.sources, source] })),
  appendReport: (chunk) =>
    set((state) => ({ report: state.report + chunk })),
  setReport: (report) => set({ report }),
  setStreaming: (streaming) => set({ streaming }),

  setModels: (models) => set({ models }),
  setSelectedModel: (model) => set({ selectedModel: model }),
  setModelsLoading: (loading) => set({ modelsLoading: loading }),

  addUploadedFiles: (files) =>
    set((state) => ({ uploadedFiles: [...state.uploadedFiles, ...files] })),
  removeUploadedFile: (id) =>
    set((state) => ({
      uploadedFiles: state.uploadedFiles.filter((f) => f.id !== id),
    })),
  clearUploadedFiles: () => set({ uploadedFiles: [] }),

  updateProgress: (progress) => set({ progress }),

  setSelectedTemplateId: (id) => set({ selectedTemplateId: id }),

  setFollowUpStreaming: (streaming) => set({ followUpStreaming: streaming }),
  setCurrentFollowUpId: (id) => set({ currentFollowUpId: id }),
  addFollowUp: (entry) =>
    set((state) => ({ followUps: [...state.followUps, entry] })),
  setFollowUps: (entries) => set({ followUps: entries }),

  setPlan: (plan) => set({ plan }),
  setSessionStatus: (status) => set({ sessionStatus: status }),
  updatePlanStepStatus: (stepId, status) =>
    set((state) => {
      if (!state.plan) return {};
      return {
        plan: {
          ...state.plan,
          steps: state.plan.steps.map((s) =>
            s.id === stepId ? { ...s, status } : s,
          ),
        },
      };
    }),
}));
