import type { Source } from '@deep-research/shared';
import { SourceCard } from './SourceCard';
import { BookOpen } from 'lucide-react';

export function SourcesPanel({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
      <div className="flex items-center gap-2 mb-3">
        <BookOpen size={14} className="text-gray-500" />
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
          Sources ({sources.length})
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
        {sources.map((source) => (
          <SourceCard key={source.id} source={source} />
        ))}
      </div>
    </div>
  );
}
