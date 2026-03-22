import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { AgentStatusIcon } from './AgentStatusIcon';
import { AgentDetails } from './AgentDetails';
import { AGENT_NAMES, AGENT_DISPLAY_NAMES } from '@deep-research/shared';
import type { AgentName, AgentStatus, AgentLogEntry } from '@deep-research/shared';

export function AgentStatusBar({
  agentStatuses,
  agentLogs,
}: {
  agentStatuses: Record<AgentName, { status: AgentStatus; action: string }>;
  agentLogs: AgentLogEntry[];
}) {
  const [expanded, setExpanded] = useState(false);

  const hasActivity = Object.values(agentStatuses).some((s) => s.status !== 'idle');

  // Find the currently active agent's action for the summary line
  const activeEntry = Object.entries(agentStatuses).find(
    ([, s]) => s.status === 'thinking' || s.status === 'tool-calling',
  ) as [AgentName, { status: AgentStatus; action: string }] | undefined;

  // Auto-expand when activity starts
  useEffect(() => {
    if (hasActivity) setExpanded(true);
  }, [hasActivity]);

  if (!hasActivity && agentLogs.length === 0) return null;

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-gray-800/50 transition-colors"
      >
        <div className="flex items-center gap-4 min-w-0">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider shrink-0">Agents</span>
          <div className="flex items-center gap-3 shrink-0">
            {AGENT_NAMES.filter((n) => agentStatuses[n]?.status !== 'idle').map((name) => (
              <div key={name} className="flex items-center gap-1.5">
                <AgentStatusIcon status={agentStatuses[name]?.status || 'idle'} />
                <span className="text-xs text-gray-400">{AGENT_DISPLAY_NAMES[name]}</span>
              </div>
            ))}
          </div>
          {/* Show current action inline when collapsed */}
          {!expanded && activeEntry && (
            <span className="text-xs text-gray-500 truncate ml-2">
              {activeEntry[1].action}
            </span>
          )}
        </div>
        {hasActivity && (
          expanded ? <ChevronUp size={14} className="text-gray-500 shrink-0" /> : <ChevronDown size={14} className="text-gray-500 shrink-0" />
        )}
      </button>

      {expanded && hasActivity && (
        <AgentDetails agentStatuses={agentStatuses} agentLogs={agentLogs} />
      )}
    </div>
  );
}
