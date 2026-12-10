import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, ClipboardCheck, Layers, Users } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/api/errors';
import { createLessonApi } from '@/api/lessons.api';
import { getDashboardApi } from '@/api/reports.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPercent, formatTime } from '@/lib/format';

// T-01: O'qituvchi bosh sahifasi (bugungi darslar, guruhlar va tezkor davomat)
export function TeacherDashboardPage() {
  const navigate = useNavigate();
  const [openingGroupId, setOpeningGroupId] = useState<number | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 'TEACHER'],
    queryFn: getDashboardApi,
  });

  // Bugungi darsda lessonId bo'lmasa, bugungi sana bilan dars yaratib darrov davomatga o'tadi (TZ T-01)
  const handleMarkTodayAttendance = async (lesson: {
    groupId: number;
    groupName: string;
    lessonId: number | null;
  }) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    if (lesson.lessonId) {
      navigate(`/teacher/lessons/${lesson.lessonId}/attendance`, {
        state: {
          groupId: lesson.groupId,
          groupName: lesson.groupName,
          lessonDate: todayIso,
        },
      });
      return;
    }

    setOpeningGroupId(lesson.groupId);
    try {
      const created = await createLessonApi(lesson.groupId, { lessonDate: todayIso });
      navigate(`/teacher/lessons/${created.id}/attendance`, {
        state: {
          groupId: lesson.groupId,
          groupName: lesson.groupName,
          lessonDate: created.lessonDate,
          topic: created.topic,
        },
      });
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setOpeningGroupId(null);
    }
  };

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(dashboardQuery.error).message}
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  const data = dashboardQuery.data;
  if (!data || data.role !== 'TEACHER') return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bosh sahifa"
        description="Bugungi darslar, tekshirilmagan topshirishlar va guruhlar ko'rsatkichlari"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Guruhlarim"
          value={data.groupsCount}
          icon={<Layers className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="O'quvchilar"
          value={data.studentsCount}
          icon={<Users className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="Tekshirilmagan topshirishlar"
          value={data.pendingSubmissionsCount}
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone={data.pendingSubmissionsCount > 0 ? 'warning' : 'success'}
        />
      </div>

      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-text">Bugungi darslar</h2>
        {data.todayLessons.length === 0 ? (
          <EmptyState title="Bugun darslar rejalashtirilmagan" />
        ) : (
          <div className="divide-y divide-border">
            {data.todayLessons.map((lesson) => (
              <div
                key={lesson.groupId}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <div className="font-semibold text-text">{lesson.groupName}</div>
                  <div className="text-xs text-muted tabular-nums">
                    {formatTime(lesson.startTime)} – {formatTime(lesson.endTime)}
                  </div>
                </div>
                <Button
                  size="sm"
                  loading={openingGroupId === lesson.groupId}
                  onClick={() => void handleMarkTodayAttendance(lesson)}
                >
                  <CalendarCheck className="h-4 w-4" />
                  Davomat belgilash
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-text">Guruhlarim holati</h2>
        {data.groups.length === 0 ? (
          <EmptyState title="Sizga biriktirilgan guruhlar yo'q" />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.groups.map((g) => (
              <Link key={g.groupId} to={`/teacher/groups/${g.groupId}`}>
                <Card className="space-y-3 hover:border-primary-600 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-text">{g.groupName}</span>
                    <span className="text-xs text-muted tabular-nums">
                      {g.enrolledCount} o'quvchi
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">O'rtacha davomat</span>
                      <span className="font-medium tabular-nums">
                        {formatPercent(g.averageAttendancePercent)}
                      </span>
                    </div>
                    <ProgressBar value={g.averageAttendancePercent} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">O'rtacha baho</span>
                      <span className="font-medium tabular-nums">
                        {formatPercent(g.averageGradePercent)}
                      </span>
                    </div>
                    <ProgressBar value={g.averageGradePercent} />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
