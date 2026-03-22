import type { Source } from '@deep-research/shared';
import { Globe, FileText, Code } from 'lucide-react';

const typeIcons: Record<string, typeof Globe> = {
  web: Globe,
  document: FileText,
  code: Code,
};

export function SourceCard({ source }: { source: Source }) {
  const Icon = typeIcons[source.type] || Globe;

  return (
    <div className="flex items-start gap-2 p-2 rounded-lg hover:bg-gray-800/50 transition-colors">
      <Icon size={14} className="text-gray-500 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-xs font-medium text-gray-300 truncate">{source.title}</div>
        <div className="text-xs text-gray-600 truncate">{source.location}</div>
        {source.snippet && (
          <div className="text-xs text-gray-500 mt-0.5 line-clamp-2">{source.snippet}</div>
        )}
      </div>
    </div>
  );
}
