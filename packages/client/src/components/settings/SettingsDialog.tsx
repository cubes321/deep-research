import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { api } from '../../services/api';

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      api.getSettings().then((s) => setSettings(s)).catch((err) => {
        console.error('Failed to load settings:', err);
        setError('Failed to load settings. Please try again.');
      });
    }
  }, [open]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await api.updateSettings(settings);
      onClose();
    } catch (err) {
      console.error('Failed to save settings:', err);
      setError('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-100">Settings</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          {/* LLM Provider Section */}
          <div className="pb-3 border-b border-gray-800">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">LLM Provider</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  API URL
                  <span className="text-gray-600 ml-1 font-normal">(any OpenAI-compatible endpoint)</span>
                </label>
                <input
                  type="text"
                  value={settings.lmStudioUrl || 'http://localhost:1234'}
                  onChange={(e) => setSettings({ ...settings, lmStudioUrl: e.target.value })}
                  placeholder="http://localhost:1234"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                />
                <p className="text-xs text-gray-600 mt-1">
                  LM Studio, Ollama, OpenRouter, Together AI, vLLM, etc.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  API Key
                  <span className="text-gray-600 ml-1 font-normal">(optional — not needed for local servers)</span>
                </label>
                <input
                  type="password"
                  value={settings.llmApiKey || ''}
                  onChange={(e) => setSettings({ ...settings, llmApiKey: e.target.value })}
                  placeholder="sk-... or leave blank for local"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Search Provider Section */}
          <div className="pb-3 border-b border-gray-800">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Search Provider</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Provider</label>
                <select
                  value={settings.searchProvider || 'brave'}
                  onChange={(e) => setSettings({ ...settings, searchProvider: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                >
                  <option value="brave">Brave Search</option>
                  <option value="tavily">Tavily</option>
                  <option value="searxng">SearXNG (self-hosted)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Brave API Key</label>
                <input
                  type="password"
                  value={settings.braveApiKey || ''}
                  onChange={(e) => setSettings({ ...settings, braveApiKey: e.target.value })}
                  placeholder="Enter Brave Search API key"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Tavily API Key</label>
                <input
                  type="password"
                  value={settings.tavilyApiKey || ''}
                  onChange={(e) => setSettings({ ...settings, tavilyApiKey: e.target.value })}
                  placeholder="Enter Tavily API key"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">SearXNG URL</label>
                <input
                  type="text"
                  value={settings.searxngUrl || 'http://localhost:8080'}
                  onChange={(e) => setSettings({ ...settings, searxngUrl: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Agent Settings */}
          <div>
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Agents</h3>
            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1">
                Agent Concurrency (1-4)
              </label>
              <input
                type="number"
                min={1}
                max={4}
                value={settings.agentConcurrency || '2'}
                onChange={(e) => setSettings({ ...settings, agentConcurrency: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-900/30 border border-red-800 text-sm text-red-300">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
