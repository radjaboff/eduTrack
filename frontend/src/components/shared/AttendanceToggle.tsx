import type { AttendanceStatus } from '@/api/types';
import { cn } from '@/lib/utils';

interface AttendanceToggleProps {
  value: AttendanceStatus | null;
  onChange: (next: AttendanceStatus) => void;
  studentName: string;
  disabled?: boolean;
}

const OPTIONS: { status: AttendanceStatus; label: string; activeClass: string }[] = [
  {
    status: 'PRESENT',
    label: 'Bor',
    activeClass: 'bg-emerald-500 text-slate-950 border-emerald-400',
  },
  {
    status: 'LATE',
    label: 'Kech',
    activeClass: 'bg-amber-400 text-slate-950 border-amber-300',
  },
  {
    status: 'ABSENT',
    label: "Yo'q",
    activeClass: 'bg-rose-500 text-white border-rose-400',
  },
];

// 3 holatli davomat belgilash segment tugmalari (mobilda kamida 44 px, TZ 4.4, T-04)
export function AttendanceToggle({
  value,
  onChange,
  studentName,
  disabled = false,
}: AttendanceToggleProps) {
  return (
    <div
      role="group"
      aria-label={`${studentName} davomati`}
      className="inline-flex w-full sm:w-auto rounded-control border border-border bg-surface p-0.5 gap-0.5"
    >
      {OPTIONS.map((opt) => {
        const isActive = value === opt.status;
        return (
          <button
            key={opt.status}
            type="button"
            disabled={disabled}
            aria-pressed={isActive}
            onClick={() => onChange(opt.status)}
            className={cn(
              'flex-1 sm:flex-initial min-w-[68px] h-11 md:h-9 rounded-[6px] px-3 text-xs font-semibold transition-colors',
              'disabled:cursor-not-allowed disabled:opacity-50',
              isActive
                ? opt.activeClass
                : 'text-muted hover:bg-white/5 hover:text-text',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
