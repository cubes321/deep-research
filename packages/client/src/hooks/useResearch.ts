import { useCallback, useEffect } from 'react';
import type { MutableRefObject } from 'react';
import { api } from '../services/api';
import { useResearchStore } from '../store/research-store';
import type { WebSocketClient } from '../services/websocket';
import type { ResearchPlan } from '@deep-research/shared';

export function useResearch(wsRef: MutableRefObject<WebSocketClient | null>) {
  const setSessions = useResearchStore((s) => s.setSessions);
  const setCurrentSession = useResearchStore((s) => s.setCurrentSession);
  const resetCurrentResearch = useResearchStore((s) => s.resetCurrentResearch);
  const setStreaming = useResearchStore((s) => s.setStreaming);
  const selectedModel = useResearchStore((s) => s.selectedModel);
  const uploadedFiles = useResearchStore((s) => s.uploadedFiles);
  const selectedTemplateId = useResearchStore((s) => s.selectedTemplateId);
  const currentSessionId = useResearchStore((s) => s.currentSessionId);
  const setFollowUpStreaming = useResearchStore((s) => s.setFollowUpStreaming);
  const setSessionStatus = useResearchStore((s) => s.setSessionStatus);

  // Load sessions on mount
  useEffect(() => {
    api.listResearch().then((data) => setSessions(data.sessions)).catch(console.error);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startResearch = useCallback(
    async (query: string) => {
      if (!selectedModel) return;

      const session = await api.createResearch(query, selectedModel);
      setCurrentSession(session);
      setStreaming(true);

      // Refresh session list
      api.listResearch().then((data) => setSessions(data.sessions)).catch(console.error);

      // Start research via WebSocket
      wsRef.current?.send({
        type: 'startResearch',
        sessionId: session.id,
        query,
        model: selectedModel,
        config: selectedTemplateId ? { templateId: selectedTemplateId } : undefined,
        files: uploadedFiles.length > 0 ? uploadedFiles : undefined,
      });
    },
    [selectedModel, uploadedFiles, selectedTemplateId, wsRef, setCurrentSession, setStreaming, setSessions],
  );

  const cancelResearch = useCallback(() => {
    if (currentSessionId) {
      wsRef.current?.send({
        type: 'cancelResearch',
        sessionId: currentSessionId,
      });
      setStreaming(false);
    }
  }, [currentSessionId, wsRef, setStreaming]);

  const resumeResearch = useCallback(
    async (sessionId: string) => {
      if (!selectedModel) return;

      // Load the session (preserves existing report/sources)
      const session = await api.getResearch(sessionId);
      setCurrentSession(session);
      setStreaming(true);

      // Send resume event via WebSocket
      wsRef.current?.send({
        type: 'resumeResearch',
        sessionId,
        model: selectedModel,
      });
    },
    [selectedModel, wsRef, setCurrentSession, setStreaming],
  );

  const loadSession = useCallback(
    async (id: string) => {
      const session = await api.getResearch(id);
      setCurrentSession(session);
    },
    [setCurrentSession],
  );

  const sendFollowUp = useCallback(
    (question: string) => {
      if (!currentSessionId || !selectedModel) return;

      setFollowUpStreaming(true);

      wsRef.current?.send({
        type: 'followUpResearch',
        sessionId: currentSessionId,
        question,
        model: selectedModel,
      });
    },
    [currentSessionId, selectedModel, wsRef, setFollowUpStreaming],
  );

  const approvePlan = useCallback(
    (plan: ResearchPlan) => {
      if (!currentSessionId || !selectedModel) return;

      setStreaming(true);
      setSessionStatus('running');

      wsRef.current?.send({
        type: 'approvePlan',
        sessionId: currentSessionId,
        plan,
        model: selectedModel,
      });
    },
    [currentSessionId, selectedModel, wsRef, setStreaming, setSessionStatus],
  );

  const rejectPlan = useCallback(() => {
    if (!currentSessionId) return;

    setSessionStatus('cancelled');
    setStreaming(false);

    wsRef.current?.send({
      type: 'rejectPlan',
      sessionId: currentSessionId,
    });
  }, [currentSessionId, wsRef, setSessionStatus, setStreaming]);

  return { startResearch, cancelResearch, resumeResearch, loadSession, resetCurrentResearch, sendFollowUp, approvePlan, rejectPlan };
}
