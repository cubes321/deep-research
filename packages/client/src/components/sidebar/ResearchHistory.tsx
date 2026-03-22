import { useResearchStore } from '../../store/research-store';
import { HistoryItem } from './HistoryItem';

export function ResearchHistory({ onResume }: { onResume?: (sessionId: string) => void }) {
  const sessions = useResearchStore((s) => s.sessions);
  const currentSessionId = useResearchStore((s) => s.currentSessionId);
  const selectSession = useResearchStore((s) => s.selectSession);

  if (sessions.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-gray-600 text-sm">
        No research sessions yet
      </div>
    );
  }

  // Group by date
  const grouped = new Map<string, typeof sessions>();
  for (const session of sessions) {
    const date = new Date(session.createdAt).toLocaleDateString();
    const group = grouped.get(date) || [];
    group.push(session);
    grouped.set(date, group);
  }

  return (
    <div className="px-2">
      {Array.from(grouped.entries()).map(([date, items]) => (
        <div key={date} className="mb-3">
          <div className="px-2 py-1 text-xs text-gray-600 font-medium">{date}</div>
          {items.map((session) => (
            <HistoryItem
              key={session.id}
              session={session}
              isActive={session.id === currentSessionId}
              onClick={() => selectSession(session.id)}
              onResume={onResume ? () => onResume(session.id) : undefined}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
