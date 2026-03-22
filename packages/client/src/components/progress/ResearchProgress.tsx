import { useResearchStore } from '../../store/research-store';
import { AGENT_DISPLAY_NAMES } from '@deep-research/shared';
import { Clock, Wrench } from 'lucide-react';

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ResearchProgress() {
  const streaming = useResearchStore((s) => s.streaming);
  const progress = useResearchStore((s) => s.progress);

  if (!streaming) return null;

  const phaseLabel =
    progress.phase === 'planning'
      ? 'Planning...'
      : progress.phase === 'synthesizing'
        ? 'Writing report...'
        : 'Researching...';

  return (
    <div className="px-4 py-2 border-b border-gray-800">
      {/* Progress bar */}
      <div className="flex items-center gap-3 mb-1.5">
        <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress.estimatedProgress}%` }}
          />
        </div>
        <span className="text-xs text-gray-500 tabular-nums w-8 text-right">
          {progress.estimatedProgress}%
        </span>
      </div>

      {/* Status details */}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="text-gray-400 font-medium">{phaseLabel}</span>

        {progress.activeAgent && (
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            {AGENT_DISPLAY_NAMES[progress.activeAgent] ?? progress.activeAgent}
          </span>
        )}

        <span className="flex items-center gap-1">
          <Clock size={11} />
          {formatElapsed(progress.elapsedMs)}
        </span>

        <span className="flex items-center gap-1">
          <Wrench size={11} />
          {progress.toolCallCount} tool calls
        </span>
      </div>
    </div>
  );
}
