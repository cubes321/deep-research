import { useCallback, useState } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import type { UploadedFile } from '@deep-research/shared';

export function FileUpload({
  files,
  onUpload,
  onRemove,
}: {
  files: UploadedFile[];
  onUpload: (files: FileList) => void;
  onRemove: (id: string) => void;
}) {
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        onUpload(e.dataTransfer.files);
      }
    },
    [onUpload],
  );

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer ${
          dragOver ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-600'
        }`}
      >
        <label className="cursor-pointer flex flex-col items-center gap-2">
          <Upload size={20} className="text-gray-500" />
          <span className="text-xs text-gray-500">
            Drop files here or click to upload
          </span>
          <input
            type="file"
            multiple
            className="hidden"
            onChange={(e) => e.target.files && onUpload(e.target.files)}
          />
        </label>
      </div>

      {files.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {files.map((file) => (
            <div
              key={file.id}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-gray-800 text-xs text-gray-300"
            >
              <FileText size={12} />
              <span className="truncate max-w-[150px]">{file.originalName}</span>
              <button onClick={() => onRemove(file.id)} className="text-gray-500 hover:text-gray-300">
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
