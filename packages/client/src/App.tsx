import { useEffect } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { Sidebar } from './components/layout/Sidebar';
import { MainPanel } from './components/layout/MainPanel';
import { ResearchInput } from './components/input/ResearchInput';
import { FileUpload } from './components/input/FileUpload';
import { ModelSelector } from './components/input/ModelSelector';
import { AgentStatusBar } from './components/agents/AgentStatusBar';
import { SourcesPanel } from './components/sources/SourcesPanel';
import { ReportPanel } from './components/report/ReportPanel';
import { SettingsDialog } from './components/settings/SettingsDialog';
import { ResearchProgress } from './components/progress/ResearchProgress';
import { TemplateSelector } from './components/input/TemplateSelector';
import { PlanEditor } from './components/plan/PlanEditor';
import { PlanProgress } from './components/plan/PlanProgress';
import { useWebSocket } from './hooks/useWebSocket';
import { useModels } from './hooks/useModels';
import { useResearch } from './hooks/useResearch';
import { useResearchStore } from './store/research-store';
import { useUIStore } from './store/ui-store';
import { api } from './services/api';

export function App() {
  const wsRef = useWebSocket();
  useModels();
  const { startResearch, resumeResearch, resetCurrentResearch, sendFollowUp, approvePlan, rejectPlan } = useResearch(wsRef);

  const agentStatuses = useResearchStore((s) => s.agentStatuses);
  const agentLogs = useResearchStore((s) => s.agentLogs);
  const sources = useResearchStore((s) => s.sources);
  const report = useResearchStore((s) => s.report);
  const streaming = useResearchStore((s) => s.streaming);
  const models = useResearchStore((s) => s.models);
  const selectedModel = useResearchStore((s) => s.selectedModel);
  const setSelectedModel = useResearchStore((s) => s.setSelectedModel);
  const modelsLoading = useResearchStore((s) => s.modelsLoading);
  const uploadedFiles = useResearchStore((s) => s.uploadedFiles);
  const addUploadedFiles = useResearchStore((s) => s.addUploadedFiles);
  const removeUploadedFile = useResearchStore((s) => s.removeUploadedFile);
  const currentSessionId = useResearchStore((s) => s.currentSessionId);
  const selectSession = useResearchStore((s) => s.selectSession);
  const setCurrentSession = useResearchStore((s) => s.setCurrentSession);
  const plan = useResearchStore((s) => s.plan);
  const sessionStatus = useResearchStore((s) => s.sessionStatus);

  const settingsOpen = useUIStore((s) => s.settingsOpen);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);

  // Load session data when selecting from history
  useEffect(() => {
    if (currentSessionId) {
      api.getResearch(currentSessionId).then(setCurrentSession).catch(console.error);
    }
  }, [currentSessionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUpload = async (files: FileList) => {
    try {
      const uploaded = await api.uploadFiles(files);
      addUploadedFiles(uploaded);
    } catch (err) {
      console.error('Upload failed:', err);
    }
  };

  // Determine what to show based on session status
  const showPlanEditor = sessionStatus === 'awaiting_approval' && plan;
  const showPlanProgress = sessionStatus === 'running' && plan;
  const showReport = !!report || streaming;

  return (
    <>
      <AppLayout
        sidebar={
          <Sidebar
            onNewResearch={resetCurrentResearch}
            onOpenSettings={() => setSettingsOpen(true)}
            onResumeResearch={resumeResearch}
          />
        }
      >
        <MainPanel>
          <div className="flex items-center justify-between">
            <ModelSelector
              models={models}
              selectedModel={selectedModel}
              onSelect={setSelectedModel}
              loading={modelsLoading}
            />
          </div>

          <TemplateSelector />

          <ResearchInput onSubmit={startResearch} disabled={streaming || !selectedModel} />

          <FileUpload
            files={uploadedFiles}
            onUpload={handleUpload}
            onRemove={removeUploadedFile}
          />

          <ResearchProgress />

          <AgentStatusBar agentStatuses={agentStatuses} agentLogs={agentLogs} />

          {showPlanEditor && (
            <PlanEditor
              plan={plan}
              onApprove={approvePlan}
              onReject={rejectPlan}
            />
          )}

          {showPlanProgress && <PlanProgress plan={plan} />}

          <SourcesPanel sources={sources} />

          {showReport && (
            <ReportPanel report={report} streaming={streaming} onFollowUp={sendFollowUp} />
          )}
        </MainPanel>
      </AppLayout>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
