import type { ResearchSession, ResearchStatus } from '@deep-research/shared';
import { Circle, CheckCircle, AlertCircle, Loader2, RotateCcw } from 'lucide-react';

const statusIcons: Record<ResearchStatus, typeof Circle> = {
  pending: Circle,
  planning: Loader2,
  awaiting_approval: Circle,
  running: Loader2,
  completed: CheckCircle,
  failed: AlertCircle,
  cancelled: AlertCircle,
};

const statusColors: Record<ResearchStatus, string> = {
  pending: 'text-gray-500',
  planning: 'text-purple-400',
  awaiting_approval: 'text-amber-400',
  running: 'text-blue-400',
  completed: 'text-green-400',
  failed: 'text-red-400',
  cancelled: 'text-yellow-400',
};

const canResume = (status: string) => status === 'failed' || status === 'cancelled';

export function HistoryItem({
  session,
  isActive,
  onClick,
  onResume,
}: {
  session: ResearchSession;
  isActive: boolean;
  onClick: () => void;
  onResume?: () => void;
}) {
  const Icon = statusIcons[session.status];
  const color = statusColors[session.status];

  return (
    <div
      className={`group flex items-start gap-2 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
        isActive ? 'bg-gray-800 text-gray-100' : 'hover:bg-gray-800/50 text-gray-400'
      }`}
      onClick={onClick}
    >
      <Icon
        size={14}
        className={`${color} mt-0.5 shrink-0 ${session.status === 'running' || session.status === 'planning' ? 'animate-spin' : ''}`}
      />
      <span className="truncate flex-1">{session.query}</span>
      {canResume(session.status) && onResume && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onResume();
          }}
          title="Resume research"
          className="opacity-0 group-hover:opacity-100 text-blue-400 hover:text-blue-300 transition-opacity shrink-0"
        >
          <RotateCcw size={13} />
        </button>
      )}
    </div>
  );
}
