import { MarkdownRenderer } from './MarkdownRenderer';
import { ReportActions } from './ReportActions';
import { FollowUpInput } from './FollowUpInput';
import { FileText } from 'lucide-react';
import { useResearchStore } from '../../store/research-store';

interface ReportPanelProps {
  report: string;
  streaming: boolean;
  onFollowUp?: (question: string) => void;
}

export function ReportPanel({ report, streaming, onFollowUp }: ReportPanelProps) {
  const followUpStreaming = useResearchStore((s) => s.followUpStreaming);
  const currentSessionId = useResearchStore((s) => s.currentSessionId);

  // Determine if session is completed (has report and not streaming)
  const isCompleted = !!report && !streaming;
  const showFollowUp = isCompleted && !!onFollowUp && !!currentSessionId;

  if (!report && !streaming) {
    return (
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 text-center">
        <FileText size={32} className="text-gray-700 mx-auto mb-3" />
        <p className="text-sm text-gray-600">Submit a research question to begin</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-gray-500" />
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
            Research Report
          </span>
          {streaming && (
            <span className="text-xs text-blue-400 animate-pulse">Generating...</span>
          )}
        </div>
        {report && <ReportActions report={report} />}
      </div>
      <MarkdownRenderer content={report || ''} />

      {showFollowUp && (
        <FollowUpInput
          onSubmit={onFollowUp}
          disabled={!currentSessionId}
          streaming={followUpStreaming}
        />
      )}
    </div>
  );
}
