import { Download, Copy, Check, ChevronDown, FileText, Globe, Printer } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { api } from '../../services/api';
import { useResearchStore } from '../../store/research-store';

export function ReportActions({ report }: { report: string }) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentSessionId = useResearchStore((s) => s.currentSessionId);

  // Close menu on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportMd = () => {
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `research-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
  };

  const handleServerExport = async (format: 'pdf' | 'html' | 'docx') => {
    if (!currentSessionId) return;
    setExporting(format);
    try {
      const blob = await api.exportResearch(currentSessionId, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = format === 'docx' ? 'docx' : format;
      a.download = `research-${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(`Export ${format} failed:`, err);
    } finally {
      setExporting(null);
      setMenuOpen(false);
    }
  };

  const handlePrint = () => {
    window.print();
    setMenuOpen(false);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
      >
        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
        {copied ? 'Copied' : 'Copy'}
      </button>

      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
        >
          <Download size={14} />
          Export
          <ChevronDown size={12} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-1 w-44 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 z-50">
            <button
              onClick={handleExportMd}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 transition-colors"
            >
              <FileText size={14} />
              Markdown (.md)
            </button>
            <button
              onClick={() => handleServerExport('html')}
              disabled={!currentSessionId || !!exporting}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              <Globe size={14} />
              {exporting === 'html' ? 'Generating...' : 'HTML (.html)'}
            </button>
            <button
              onClick={() => handleServerExport('pdf')}
              disabled={!currentSessionId || !!exporting}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              <FileText size={14} />
              {exporting === 'pdf' ? 'Generating...' : 'PDF (.pdf)'}
            </button>
            <button
              onClick={() => handleServerExport('docx')}
              disabled={!currentSessionId || !!exporting}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              <FileText size={14} />
              {exporting === 'docx' ? 'Generating...' : 'Word (.docx)'}
            </button>
            <div className="border-t border-gray-700 my-1" />
            <button
              onClick={handlePrint}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-gray-700 transition-colors"
            >
              <Printer size={14} />
              Print
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
