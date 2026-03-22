import { AGENT_NAMES, AGENT_DISPLAY_NAMES } from '@deep-research/shared';
import type { AgentName, AgentStatus, AgentLogEntry } from '@deep-research/shared';
import { AgentStatusIcon } from './AgentStatusIcon';

export function AgentDetails({
  agentStatuses,
  agentLogs,
}: {
  agentStatuses: Record<AgentName, { status: AgentStatus; action: string }>;
  agentLogs: AgentLogEntry[];
}) {
  return (
    <div className="border-t border-gray-800 px-4 py-3 space-y-3">
      {AGENT_NAMES.map((name) => {
        const status = agentStatuses[name];
        if (!status || status.status === 'idle') return null;

        const logs = agentLogs.filter((l) => l.agentName === name).slice(-5);

        return (
          <div key={name} className="text-xs">
            <div className="flex items-center gap-2 mb-1">
              <AgentStatusIcon status={status.status} />
              <span className="font-medium text-gray-300">{AGENT_DISPLAY_NAMES[name]}</span>
              <span className="text-gray-500">{status.action}</span>
            </div>
            {logs.length > 0 && (
              <div className="ml-5 space-y-0.5">
                {logs.map((log, i) => (
                  <div key={i} className="text-gray-600">
                    <span className="text-gray-700">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    {' '}{log.action}
                    {log.detail && <span className="text-gray-700"> — {log.detail}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
