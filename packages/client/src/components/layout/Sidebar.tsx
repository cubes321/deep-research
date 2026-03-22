import { ResearchHistory } from '../sidebar/ResearchHistory';
import { PlusCircle, Settings } from 'lucide-react';

export function Sidebar({
  onNewResearch,
  onOpenSettings,
  onResumeResearch,
}: {
  onNewResearch: () => void;
  onOpenSettings: () => void;
  onResumeResearch: (sessionId: string) => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-gray-800">
        <h1 className="text-lg font-semibold text-gray-100">Deep Research</h1>
        <p className="text-xs text-gray-500 mt-0.5">Powered by LM Studio</p>
      </div>

      <div className="p-3">
        <button
          onClick={onNewResearch}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
        >
          <PlusCircle size={16} />
          New Research
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <ResearchHistory onResume={onResumeResearch} />
      </div>

      <div className="p-3 border-t border-gray-800">
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-800 text-gray-400 text-sm transition-colors"
        >
          <Settings size={16} />
          Settings
        </button>
      </div>
    </div>
  );
}
