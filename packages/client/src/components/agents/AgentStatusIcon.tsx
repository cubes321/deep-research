import type { AgentStatus } from '@deep-research/shared';
import { Circle, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

const iconMap: Record<AgentStatus, { icon: typeof Circle; color: string; spin?: boolean }> = {
  idle: { icon: Circle, color: 'text-gray-600' },
  thinking: { icon: Loader2, color: 'text-blue-400', spin: true },
  'tool-calling': { icon: Loader2, color: 'text-amber-400', spin: true },
  complete: { icon: CheckCircle, color: 'text-green-400' },
  error: { icon: AlertCircle, color: 'text-red-400' },
};

export function AgentStatusIcon({ status }: { status: AgentStatus }) {
  const { icon: Icon, color, spin } = iconMap[status];
  return <Icon size={12} className={`${color} ${spin ? 'animate-spin' : ''}`} />;
}
