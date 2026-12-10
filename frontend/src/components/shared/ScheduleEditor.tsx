import { Plus, Trash2 } from 'lucide-react';
import type { DayOfWeek, ScheduleSlot } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { DAY_OF_WEEK_LABELS } from '@/lib/enums';
import { WEEK_DAYS } from './scheduleValidation';

interface ScheduleEditorProps {
  value: ScheduleSlot[];
  onChange: (next: ScheduleSlot[]) => void;
  error?: string;
}

// Guruh dars jadvalini (hafta kuni + boshlanish + tugash) tahrirlovchi komponent (TZ 4.4)
export function ScheduleEditor({ value, onChange, error }: ScheduleEditorProps) {
  // Yangi bo'sh qator qo'shadi (hali tanlanmagan keyingi kun bilan)
  const handleAddRow = () => {
    const used = new Set(value.map((s) => s.dayOfWeek));
    const nextDay = WEEK_DAYS.find((d) => !used.has(d)) ?? 'MONDAY';
    onChange([...value, { dayOfWeek: nextDay, startTime: '09:00', endTime: '10:30' }]);
  };

  // Belgilangan qatorni o'chiradi
  const handleRemoveRow = (index: number) => {
    onChange(value.filter((_, idx) => idx !== index));
  };

  // Qatorning bitta maydonini yangilaydi
  const handleUpdateRow = (index: number, patch: Partial<ScheduleSlot>) => {
    onChange(value.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-text">
          Dars jadvali <span className="text-danger">*</span>
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={value.length >= 7}
          onClick={handleAddRow}
        >
          <Plus className="h-3.5 w-3.5" />
          Kun qo'shish
        </Button>
      </div>

      <div className="space-y-2">
        {value.map((slot, index) => (
          <div
            key={index}
            className="grid grid-cols-1 gap-2 rounded-control border border-border bg-bg p-2.5 sm:grid-cols-12 sm:items-center"
          >
            <div className="sm:col-span-5">
              <select
                aria-label={`${index + 1}-dars kuni`}
                value={slot.dayOfWeek}
                onChange={(e) =>
                  handleUpdateRow(index, { dayOfWeek: e.target.value as DayOfWeek })
                }
                className="h-10 w-full rounded-control border border-border bg-surface px-2.5 text-sm text-text"
              >
                {WEEK_DAYS.map((day) => (
                  <option key={day} value={day}>
                    {DAY_OF_WEEK_LABELS[day].full}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 sm:col-span-6">
              <input
                type="time"
                aria-label={`${index + 1}-boshlanish vaqti`}
                value={slot.startTime.slice(0, 5)}
                onChange={(e) => handleUpdateRow(index, { startTime: e.target.value })}
                className="h-10 w-full rounded-control border border-border bg-surface px-2 text-sm text-text tabular-nums"
              />
              <span className="text-xs text-muted">–</span>
              <input
                type="time"
                aria-label={`${index + 1}-tugash vaqti`}
                value={slot.endTime.slice(0, 5)}
                onChange={(e) => handleUpdateRow(index, { endTime: e.target.value })}
                className="h-10 w-full rounded-control border border-border bg-surface px-2 text-sm text-text tabular-nums"
              />
            </div>

            <div className="flex justify-end sm:col-span-1">
              <button
                type="button"
                aria-label={`${index + 1}-qatorni o'chirish`}
                disabled={value.length <= 1}
                onClick={() => handleRemoveRow(index)}
                className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-danger-bg hover:text-danger disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
