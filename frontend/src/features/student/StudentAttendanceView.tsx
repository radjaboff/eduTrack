import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { getStudentAttendanceApi } from '@/api/attendance.api';
import { listStudentGroupsApi } from '@/api/enrollments.api';
import { parseApiError } from '@/api/errors';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { AttendanceStatusBadge } from '@/components/shared/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate, formatPercent } from '@/lib/format';

interface StudentAttendanceViewProps {
  studentId: number;
  fixedGroupId?: number;
  onLoadedStudentName?: (fullName: string) => void;
}

// St-06 va P-02 uchun umumiy o'quvchi davomati ko'rinishi (foiz doirasi, sonlar va jadval)
export function StudentAttendanceView({
  studentId,
  fixedGroupId,
  onLoadedStudentName,
}: StudentAttendanceViewProps) {
  const [groupId, setGroupId] = useState(fixedGroupId ? String(fixedGroupId) : '');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const groupsQuery = useQuery({
    queryKey: ['student-groups', studentId],
    queryFn: () => listStudentGroupsApi(studentId),
    enabled: !fixedGroupId && Number.isFinite(studentId) && studentId > 0,
  });

  const attendanceQuery = useQuery({
    queryKey: ['student-attendance', studentId, { groupId, from, to }],
    queryFn: async () => {
      const data = await getStudentAttendanceApi(studentId, {
        groupId: groupId ? Number(groupId) : undefined,
        from: from || undefined,
        to: to || undefined,
      });
      onLoadedStudentName?.(data.student.fullName);
      return data;
    },
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const data = attendanceQuery.data;
  const percent = data?.percent ?? 0;
  const ringColor =
    percent >= 80 ? 'border-success text-success' : percent >= 50 ? 'border-warning text-warning' : 'border-danger text-danger';

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {!fixedGroupId && (
            <Select
              label="Guruh"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Barcha guruhlar"
              options={(groupsQuery.data ?? []).map((item) => ({
                value: String(item.group.id),
                label: item.group.name,
              }))}
            />
          )}
          <Input type="date" label="Dan" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" label="Gacha" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </Card>

      {attendanceQuery.isLoading ? (
        <Skeleton className="h-52 w-full" />
      ) : attendanceQuery.isError ? (
        <ErrorState
          message={parseApiError(attendanceQuery.error).message}
          onRetry={() => void attendanceQuery.refetch()}
        />
      ) : data ? (
        <>
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 text-lg font-semibold tabular-nums ${ringColor}`}
              >
                {formatPercent(data.percent)}
              </div>
              <div className="space-y-1">
                <div className="text-base font-semibold text-text">Davomat ko'rsatkichi</div>
                <div className="flex flex-wrap gap-3 text-xs font-medium text-muted tabular-nums">
                  <span className="text-success">Bor: {data.presentCount}</span>
                  <span className="text-warning">Kech: {data.lateCount}</span>
                  <span className="text-danger">Yo'q: {data.absentCount}</span>
                  <span>Jami: {data.markedLessons}</span>
                </div>
              </div>
            </div>

            <div className="w-full sm:max-w-xs space-y-1.5">
              <ProgressBar value={data.percent} />
              <p className="flex items-center gap-1.5 text-xs text-muted">
                <Info className="h-3.5 w-3.5 shrink-0" />
                Kech qolish davomat foizida qisman hisoblanadi
              </p>
            </div>
          </Card>

          {data.records.length === 0 ? (
            <EmptyState title="Davomat yozuvlari topilmadi" />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {data.records.map((rec) => (
                  <div
                    key={rec.lessonId}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                  >
                    <div>
                      <div className="font-medium text-text tabular-nums">
                        {formatDate(rec.lessonDate)} · {rec.groupName}
                      </div>
                      {rec.note && <div className="mt-0.5 text-xs text-muted">{rec.note}</div>}
                    </div>
                    <AttendanceStatusBadge status={rec.status} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : null}
    </div>
  );
}
