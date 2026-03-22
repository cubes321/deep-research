import { useState, type KeyboardEvent } from 'react';
import { Search } from 'lucide-react';

export function ResearchInput({
  onSubmit,
  disabled,
}: {
  onSubmit: (query: string) => void;
  disabled: boolean;
}) {
  const [query, setQuery] = useState('');

  const handleSubmit = () => {
    const trimmed = query.trim();
    if (trimmed && !disabled) {
      onSubmit(trimmed);
      setQuery('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
      <div className="flex gap-3">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="What would you like to research?"
          disabled={disabled}
          rows={2}
          className="flex-1 bg-transparent text-gray-100 placeholder-gray-600 resize-none outline-none text-sm"
        />
        <button
          onClick={handleSubmit}
          disabled={disabled || !query.trim()}
          className="self-end px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium transition-colors flex items-center gap-2 shrink-0"
        >
          <Search size={16} />
          Research
        </button>
      </div>
    </div>
  );
}
