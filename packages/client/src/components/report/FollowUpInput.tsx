import { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, Loader2 } from 'lucide-react';

interface FollowUpInputProps {
  onSubmit: (question: string) => void;
  disabled: boolean;
  streaming: boolean;
}

export function FollowUpInput({ onSubmit, disabled, streaming }: FollowUpInputProps) {
  const [question, setQuestion] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
    }
  }, [question]);

  const handleSubmit = () => {
    const trimmed = question.trim();
    if (!trimmed || disabled || streaming) return;
    onSubmit(trimmed);
    setQuestion('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="mt-6 pt-4 border-t border-gray-800">
      <div className="flex items-center gap-2 mb-2">
        <MessageCircle size={14} className="text-gray-500" />
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
          Ask a Follow-Up Question
        </span>
        {streaming && (
          <span className="flex items-center gap-1 text-xs text-blue-400 animate-pulse">
            <Loader2 size={12} className="animate-spin" />
            Thinking...
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <textarea
          ref={textareaRef}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a follow-up question about this research..."
          disabled={disabled || streaming}
          rows={1}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-600 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <button
          onClick={handleSubmit}
          disabled={!question.trim() || disabled || streaming}
          className="flex-shrink-0 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg px-3 py-2 transition-colors"
          title="Send follow-up question"
        >
          {streaming ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
      <p className="text-xs text-gray-600 mt-1">
        Press Enter to send, Shift+Enter for new line
      </p>
    </div>
  );
}
