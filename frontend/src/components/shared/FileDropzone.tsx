import { useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ProgressBar } from '@/components/ui/ProgressBar';

// Ruxsat etilgan fayl kengaytmalari (TZ 3.7)
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'pptx', 'xlsx', 'txt', 'png', 'jpg', 'jpeg', 'zip'];

interface FileDropzoneProps {
  file: File | null;
  onChange: (file: File | null) => void;
  maxSizeMb?: number;
  uploadProgress?: number | null;
  disabled?: boolean;
  error?: string;
}

// Faylni sudrab tashlash yoki tanlash, turi va hajmini tekshirish komponenti (TZ 3.7)
export function FileDropzone({
  file,
  onChange,
  maxSizeMb = 10,
  uploadProgress = null,
  disabled = false,
  error,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Fayl kengaytmasi va hajmini serverga yuborishdan oldin tekshiradi
  const validateAndSelect = (candidate: File | null) => {
    if (!candidate) return;
    setLocalError(null);

    const ext = candidate.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setLocalError(
        `Ruxsat etilmagan fayl turi. Mumkin: ${ALLOWED_EXTENSIONS.join(', ')}`,
      );
      return;
    }

    const maxBytes = maxSizeMb * 1024 * 1024;
    if (candidate.size > maxBytes) {
      setLocalError(`Fayl hajmi ${maxSizeMb} MB dan oshmasligi kerak`);
      return;
    }

    onChange(candidate);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    validateAndSelect(selected);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndSelect(dropped);
  };

  const displayError = localError || error;

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={cn(
          'rounded-card border-2 border-dashed p-5 text-center transition-colors',
          dragOver ? 'border-primary-600 bg-primary-50/50' : 'border-border bg-bg',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          disabled={disabled}
          accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')}
          onChange={handleFileInput}
          className="sr-only"
        />

        {!file ? (
          <label
            htmlFor={inputId}
            className={cn(
              'flex flex-col items-center gap-2',
              !disabled && 'cursor-pointer',
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-primary-600 shadow-sm">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div className="text-sm font-medium text-text">
              Faylni shu yerga tashlang yoki <span className="text-primary-600">tanlang</span>
            </div>
            <div className="text-xs text-muted">
              PDF, DOCX, PPTX, XLSX, TXT, PNG, JPG, ZIP · Maksimal {maxSizeMb} MB
            </div>
          </label>
        ) : (
          <div className="space-y-2.5 text-left">
            <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-5 w-5 shrink-0 text-primary-600" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-text">{file.name}</div>
                  <div className="text-xs text-muted tabular-nums">
                    {formatFileSize(file.size)}
                  </div>
                </div>
              </div>
              {!disabled && (
                <button
                  type="button"
                  aria-label="Faylni olib tashlash"
                  onClick={() => {
                    setLocalError(null);
                    onChange(null);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-muted hover:bg-danger-bg hover:text-danger"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {uploadProgress !== null && uploadProgress > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted tabular-nums">
                  <span>Yuklanmoqda...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <ProgressBar value={uploadProgress} tone="primary" />
              </div>
            )}
          </div>
        )}
      </div>

      {displayError && (
        <p className="text-xs text-danger" role="alert">
          {displayError}
        </p>
      )}
    </div>
  );
}
