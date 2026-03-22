import { ChevronDown } from 'lucide-react';

export function ModelSelector({
  models,
  selectedModel,
  onSelect,
  loading,
}: {
  models: { id: string; name: string }[];
  selectedModel: string;
  onSelect: (model: string) => void;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="text-xs text-gray-500 px-2 py-1">
        Loading models...
      </div>
    );
  }

  if (models.length === 0) {
    return (
      <div className="text-xs text-yellow-500 px-2 py-1">
        No models loaded in LM Studio
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      <select
        value={selectedModel}
        onChange={(e) => onSelect(e.target.value)}
        className="appearance-none bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 pr-8 text-xs text-gray-300 outline-none focus:border-blue-500 cursor-pointer"
      >
        {models.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
    </div>
  );
}
