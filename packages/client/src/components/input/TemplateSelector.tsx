import { RESEARCH_TEMPLATES } from '@deep-research/shared';
import { useResearchStore } from '../../store/research-store';
import { Search, BarChart3, BookOpen, GraduationCap } from 'lucide-react';

const iconMap: Record<string, typeof Search> = {
  Search,
  BarChart3,
  BookOpen,
  GraduationCap,
};

export function TemplateSelector() {
  const selectedTemplateId = useResearchStore((s) => s.selectedTemplateId);
  const setSelectedTemplateId = useResearchStore((s) => s.setSelectedTemplateId);

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {RESEARCH_TEMPLATES.map((template) => {
        const Icon = iconMap[template.icon] || Search;
        const isSelected = selectedTemplateId === template.id;

        return (
          <button
            key={template.id}
            onClick={() => setSelectedTemplateId(isSelected ? null : template.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all border ${
              isSelected
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-gray-800/50 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300'
            }`}
          >
            <Icon size={13} />
            <span className="font-medium">{template.name}</span>
          </button>
        );
      })}
    </div>
  );
}
