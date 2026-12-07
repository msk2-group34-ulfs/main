"use client";

import { useState } from "react";
import { ImagePlus, X, AlertCircle } from "lucide-react";

interface PhotoUploaderProps {
  files: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMb?: number;
}

// Multi-photo selector enforcing count and 5MB size constraints (FR5, FR8)
export function PhotoUploader({
  files,
  onChange,
  maxFiles = 3,
  maxSizeMb = 5,
}: PhotoUploaderProps) {
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    if (files.length + selected.length > maxFiles) {
      setError(`Maximum ${maxFiles} photos allowed.`);
      return;
    }

    const oversized = selected.find((f) => f.size > maxSizeMb * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the ${maxSizeMb}MB limit.`);
      return;
    }

    onChange([...files, ...selected]);
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2.5">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center transition hover:border-[#0b3b6e]/50 hover:bg-slate-50">
        <ImagePlus className="h-6 w-6 text-[#0b3b6e]" />
        <span className="mt-1.5 text-xs font-semibold text-slate-700">
          Click to upload item photos ({files.length}/{maxFiles})
        </span>
        <span className="mt-0.5 text-[11px] text-slate-400">
          PNG, JPG or WEBP up to {maxSizeMb}MB each
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
      </label>

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {files.map((file, idx) => (
            <div
              key={`${file.name}-${idx}`}
              className="relative flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <span className="truncate text-slate-700">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(idx)}
                aria-label="Remove photo"
                className="ml-2 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}