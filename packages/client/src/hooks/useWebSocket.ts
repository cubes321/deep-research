import { useEffect, useRef } from 'react';
import { WebSocketClient } from '../services/websocket';
import { useResearchStore } from '../store/research-store';

export function useWebSocket() {
  const clientRef = useRef<WebSocketClient | null>(null);

  const updateAgentStatus = useResearchStore((s) => s.updateAgentStatus);
  const addAgentLog = useResearchStore((s) => s.addAgentLog);
  const addSource = useResearchStore((s) => s.addSource);
  const appendReport = useResearchStore((s) => s.appendReport);
  const setReport = useResearchStore((s) => s.setReport);
  const setStreaming = useResearchStore((s) => s.setStreaming);
  const updateProgress = useResearchStore((s) => s.updateProgress);
  const setFollowUpStreaming = useResearchStore((s) => s.setFollowUpStreaming);
  const addFollowUp = useResearchStore((s) => s.addFollowUp);
  const setPlan = useResearchStore((s) => s.setPlan);
  const setSessionStatus = useResearchStore((s) => s.setSessionStatus);
  const updatePlanStepStatus = useResearchStore((s) => s.updatePlanStepStatus);

  useEffect(() => {
    const client = new WebSocketClient();
    clientRef.current = client;
    client.connect();

    const unsubscribe = client.onEvent((event) => {
      switch (event.type) {
        case 'agentStatusUpdate':
          updateAgentStatus(event.agentName, event.status, event.action);
          addAgentLog({
            agentName: event.agentName,
            timestamp: new Date().toISOString(),
            action: event.action,
          });
          break;
        case 'sourceDiscovered':
          addSource(event.source);
          break;
        case 'reportChunk':
          setStreaming(!event.done);
          appendReport(event.chunk);
          break;
        case 'researchComplete':
          setStreaming(false);
          setReport(event.report);
          break;
        case 'progressUpdate':
          updateProgress({
            elapsedMs: event.elapsedMs,
            toolCallCount: event.toolCallCount,
            activeAgent: event.activeAgent,
            phase: event.phase,
            estimatedProgress: event.estimatedProgress,
          });
          break;
        case 'planGenerated':
          setPlan(event.plan);
          setSessionStatus('awaiting_approval');
          break;
        case 'planStepStarted':
          updatePlanStepStatus(event.stepId, 'running');
          break;
        case 'planStepCompleted':
          updatePlanStepStatus(event.stepId, 'completed');
          break;
        case 'followUpChunk':
          setFollowUpStreaming(!event.done);
          appendReport(`${event.chunk}`);
          break;
        case 'followUpComplete':
          setFollowUpStreaming(false);
          // Append the follow-up answer to the visible report
          appendReport(`\n\n---\n\n## Follow-Up\n\n${event.answer}`);
          addFollowUp({
            id: event.followUpId,
            question: '',
            answer: event.answer,
            timestamp: new Date().toISOString(),
          });
          break;
        case 'error':
          console.error('Research error:', event.message);
          if (event.agentName) {
            updateAgentStatus(event.agentName, 'error', event.message);
          }
          setStreaming(false);
          setFollowUpStreaming(false);
          break;
      }
    });

    return () => {
      unsubscribe();
      client.disconnect();
    };
  }, [updateAgentStatus, addAgentLog, addSource, appendReport, setReport, setStreaming, updateProgress, setFollowUpStreaming, addFollowUp, setPlan, setSessionStatus, updatePlanStepStatus]);

  return clientRef;
}
