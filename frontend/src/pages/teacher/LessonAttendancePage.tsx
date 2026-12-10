import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCheck, MessageSquarePlus, Save, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { getLessonAttendanceApi, markLessonAttendanceApi } from '@/api/attendance.api';
import { parseApiError } from '@/api/errors';
import type { AttendanceStatus } from '@/api/types';
import { AttendanceToggle } from '@/components/shared/AttendanceToggle';
import { buildAttendanceRecords } from '@/components/shared/attendanceUtils';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface AttendanceRowState {
  studentId: number;
  fullName: string;
  status: AttendanceStatus | null;
  note: string;
  noteExpanded: boolean;
}

interface LessonRouteState {
  groupId?: number;
  groupName?: string;
  lessonDate?: string;
  topic?: string | null;
}

// T-04: O'qituvchi uchun dars davomatini tezkor (mobile-first) belgilash sahifasi
export function LessonAttendancePage() {
  const { lessonId } = useParams();
  const numericLessonId = Number(lessonId);
  const location = useLocation();
  const queryClient = useQueryClient();

  const routeState = (location.state as LessonRouteState | null) ?? {};
  const todayIso = new Date().toISOString().slice(0, 10);
  const isFutureLesson = Boolean(routeState.lessonDate && routeState.lessonDate > todayIso);

  const [rows, setRows] = useState<AttendanceRowState[]>([]);

  const attendanceQuery = useQuery({
    queryKey: ['lesson-attendance', numericLessonId],
    queryFn: () => getLessonAttendanceApi(numericLessonId),
    enabled: Number.isFinite(numericLessonId) && numericLessonId > 0,
  });

  useEffect(() => {
    if (!attendanceQuery.data) return;
    setRows(
      attendanceQuery.data.map((item) => ({
        studentId: item.studentId,
        fullName: item.fullName,
        status: item.status,
        note: item.note ?? '',
        noteExpanded: Boolean(item.note),
      })),
    );
  }, [attendanceQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      markLessonAttendanceApi(numericLessonId, {
        records: buildAttendanceRecords(rows),
      }),
    onSuccess: (updated) => {
      toast.success('Davomat saqlandi');
      queryClient.setQueryData(['lesson-attendance', numericLessonId], updated);
      void queryClient.invalidateQueries({ queryKey: ['student-attendance'] });
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Barcha o'quvchilar holatini bir bosishda belgilaydi
  const setAllStatus = (status: AttendanceStatus) => {
    setRows((prev) => prev.map((r) => ({ ...r, status })));
  };

  // Bitta o'quvchi holatini o'zgartiradi
  const updateRow = (studentId: number, patch: Partial<AttendanceRowState>) => {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, ...patch } : r)));
  };

  const presentCount = rows.filter((r) => r.status === 'PRESENT').length;
  const lateCount = rows.filter((r) => r.status === 'LATE').length;
  const absentCount = rows.filter((r) => r.status === 'ABSENT').length;
  const markedCount = presentCount + lateCount + absentCount;

  const headerTitle = routeState.groupName
    ? `${routeState.groupName} · ${formatDate(routeState.lessonDate)}`
    : `Dars #${numericLessonId} davomati`;

  return (
    <div className="space-y-4">
      <PageHeader
        title={headerTitle}
        description={routeState.topic || 'Har bir o‘quvchi uchun davomat holatini belgilang'}
        backTo={
          routeState.groupId
            ? `/teacher/groups/${routeState.groupId}?tab=darslar`
            : '/teacher/groups'
        }
        backLabel="Darslar ro'yxati"
      />

      {isFutureLesson && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-control border border-amber-500/30 bg-warning-bg p-3 text-sm text-warning"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Kelajakdagi dars uchun davomat belgilab bo'lmaydi</span>
        </div>
      )}

      {attendanceQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-16 w-full" />
          ))}
        </div>
      ) : attendanceQuery.isError ? (
        <ErrorState
          message={parseApiError(attendanceQuery.error).message}
          onRetry={() => void attendanceQuery.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState title="Guruhda faol o'quvchilar yo'q" />
      ) : (
        <Card className="p-0 overflow-hidden">
          {/* Tezkor tugmalar va hisoblagich */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-2/60 px-4 py-3">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={isFutureLesson}
                onClick={() => setAllStatus('PRESENT')}
              >
                <CheckCheck className="h-3.5 w-3.5 text-success" />
                Hammasi bor
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={isFutureLesson}
                onClick={() => setAllStatus('ABSENT')}
              >
                <XCircle className="h-3.5 w-3.5 text-danger" />
                Hammasi yo'q
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
              <span className="text-success">Bor {presentCount}</span>
              <span className="text-warning">Kech {lateCount}</span>
              <span className="text-danger">Yo'q {absentCount}</span>
            </div>
          </div>

          {/* O'quvchilar ro'yxati */}
          <div className="divide-y divide-border">
            {rows.map((row) => {
              const unmarked = row.status === null;
              return (
                <div
                  key={row.studentId}
                  className={cn(
                    'space-y-2.5 px-4 py-3.5 transition-colors',
                    unmarked && 'bg-surface-2/40',
                  )}
                >
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-text">{row.fullName}</span>
                        {unmarked && (
                          <span className="text-xs text-muted">Belgilanmagan</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <AttendanceToggle
                        value={row.status}
                        studentName={row.fullName}
                        disabled={isFutureLesson}
                        onChange={(next) => updateRow(row.studentId, { status: next })}
                      />
                      <button
                        type="button"
                        aria-label={`${row.fullName} uchun izoh`}
                        disabled={isFutureLesson}
                        onClick={() =>
                          updateRow(row.studentId, { noteExpanded: !row.noteExpanded })
                        }
                        className={cn(
                          'flex h-11 md:h-9 w-11 md:w-9 shrink-0 items-center justify-center rounded-control border border-border text-muted hover:bg-white/10 hover:text-text',
                          row.note && 'border-primary-600 text-primary-600 bg-primary-50',
                        )}
                      >
                        <MessageSquarePlus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {row.noteExpanded && (
                    <input
                      type="text"
                      maxLength={255}
                      disabled={isFutureLesson}
                      value={row.note}
                      onChange={(e) => updateRow(row.studentId, { note: e.target.value })}
                      placeholder="Izoh (255 belgigacha)..."
                      aria-label={`${row.fullName} davomat izohi`}
                      className="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-text placeholder:text-muted"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end border-t border-border bg-surface-2/60 px-4 py-3">
            <Button
              disabled={isFutureLesson || markedCount === 0}
              loading={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
              className="w-full sm:w-auto"
            >
              <Save className="h-4 w-4" />
              Saqlash ({markedCount} ta)
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
