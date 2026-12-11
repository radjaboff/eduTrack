import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CalendarPlus,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { getGroupAttendanceMatrixApi, markLessonAttendanceApi } from '@/api/attendance.api';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import {
  completeLessonApi,
  generateModuleLessonsApi,
  rescheduleLessonApi,
  updateLessonTopicApi,
} from '@/api/lessons.api';
import type {
  AttendanceStatus,
  Group,
  MatrixLessonItem,
  RescheduleMode,
  Role,
} from '@/api/types';
import { Modal } from '@/components/shared/Modal';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { downloadCsvFile } from '@/lib/exportCsv';
import { formatTime, todayTashkentIso } from '@/lib/format';
import { cn } from '@/lib/utils';
import { formatLessonDateShort } from '@/utils/schedule';

// Katakcha ichidagi vaqtinchalik davomat holati
interface DraftCell {
  status: AttendanceStatus;
  note: string;
}

// Holatlar aylanishi (bosilganda navbatma-navbat o'zgaradi)
const STATUS_CYCLE: AttendanceStatus[] = ['PRESENT', 'LATE', 'ABSENT'];

const STATUS_LABEL_UZ: Record<AttendanceStatus, string> = {
  PRESENT: 'Bor',
  LATE: 'Kech',
  ABSENT: "Yo'q",
};

const LESSON_STATUS_BADGE: Record<
  MatrixLessonItem['status'],
  { label: string; variant: 'muted' | 'success' | 'danger' | 'info' }
> = {
  SCHEDULED: { label: 'Rejalashtirilgan', variant: 'info' },
  COMPLETED: { label: 'Yakunlangan', variant: 'success' },
  CANCELLED: { label: 'Bekor qilingan', variant: 'danger' },
};

interface MatrixAttendanceViewProps {
  groupId: number;
  role: Role;
  onSelectGroup?: (groupId: number) => void;
  showGroupSidebar?: boolean;
}

// O'quvchi x Dars ko'rinishidagi 12-darsli (yoki 8/20) Matrix Davomat Jadvali
export function MatrixAttendanceView({
  groupId,
  role,
  onSelectGroup,
  showGroupSidebar = false,
}: MatrixAttendanceViewProps) {
  const queryClient = useQueryClient();
  const isTeacher = role === 'TEACHER';
  const isAdmin = role === 'ADMIN';

  // Chap guruhlar ro'yxati holati
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [groupFilter, setGroupFilter] = useState<'ALL' | 'ACTIVE' | 'FINISHED'>('ACTIVE');
  const [groupSearch, setGroupSearch] = useState('');

  // Tanlangan modul va faol dars holati
  const [selectedModule, setSelectedModule] = useState<number | undefined>(undefined);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);

  // Saqlanmagan katakcha o'zgarishlari: lessonId -> (studentId -> DraftCell)
  const [drafts, setDrafts] = useState<Record<number, Record<number, DraftCell>>>({});

  // Izoh / status modali (katakchaga izoh yozish uchun)
  const [cellModal, setCellModal] = useState<{
    lesson: MatrixLessonItem;
    studentId: number;
    studentName: string;
    status: AttendanceStatus;
    note: string;
  } | null>(null);

  // Yangi modul yaratish modali (ADMIN)
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [newModuleStart, setNewModuleStart] = useState('');
  const [newModuleCount, setNewModuleCount] = useState('12');

  // Darsni ko'chirish / surish / bekor qilish modali (ADMIN)
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState<RescheduleMode>('SHIFT');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  // Dars mavzusini tahrirlash modali
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [topicValue, setTopicValue] = useState('');

  // Guruh o'zgarganda tanlangan modul va draftlarni tozalaymiz
  useEffect(() => {
    setSelectedModule(undefined);
    setActiveLessonId(null);
    setDrafts({});
  }, [groupId]);

  const groupsQuery = useQuery({
    queryKey: ['matrix-sidebar-groups', role],
    queryFn: () => listGroupsApi({ size: 100 }),
    enabled: showGroupSidebar,
  });

  const matrixQuery = useQuery({
    queryKey: ['attendance-matrix', groupId, selectedModule ?? 'auto'],
    queryFn: () => getGroupAttendanceMatrixApi(groupId, selectedModule),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const matrix = matrixQuery.data;

  // Darslar yuklanganda eng dolzarb darsni (bugungi yoki oxirgi rejalashtirilgan) faol qilamiz
  useEffect(() => {
    if (!matrix || matrix.lessons.length === 0) {
      setActiveLessonId(null);
      return;
    }
    const stillExists = matrix.lessons.some((l) => l.id === activeLessonId);
    if (stillExists) return;

    const todayIso = todayTashkentIso();
    const todayLesson = matrix.lessons.find((l) => l.lessonDate === todayIso);
    const firstScheduled = matrix.lessons.find(
      (l) => l.status === 'SCHEDULED' && l.lessonDate <= todayIso,
    );
    const fallback =
      todayLesson ??
      firstScheduled ??
      matrix.lessons.find((l) => l.status === 'SCHEDULED') ??
      matrix.lessons[matrix.lessons.length - 1];
    setActiveLessonId(fallback.id);
  }, [matrix, activeLessonId]);

  // Yangi modul yaratish modalini ochganda guruhning standart darslar sonini qo'yamiz
  useEffect(() => {
    if (matrix) {
      setNewModuleCount(String(matrix.lessonsPerModule || 12));
    }
  }, [matrix]);

  const activeLesson = useMemo(
    () => matrix?.lessons.find((l) => l.id === activeLessonId) ?? null,
    [matrix, activeLessonId],
  );

  const todayIso = todayTashkentIso();
  const canEditLesson = (lesson: MatrixLessonItem | null) =>
    Boolean(isTeacher && lesson && lesson.status !== 'CANCELLED' && lesson.lessonDate <= todayIso);

  const invalidateMatrix = () => {
    void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
    void queryClient.invalidateQueries({ queryKey: ['group-lessons', groupId] });
    void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  // Davomatni saqlash mutatsiyasi
  const saveAttendanceMutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(drafts);
      for (const [lessonIdStr, studentMap] of entries) {
        const records = Object.entries(studentMap).map(([studentIdStr, val]) => ({
          studentId: Number(studentIdStr),
          status: val.status,
          note: val.note.trim() || undefined,
        }));
        if (records.length > 0) {
          await markLessonAttendanceApi(Number(lessonIdStr), { records });
        }
      }
    },
    onSuccess: () => {
      toast.success('Davomat saqlandi');
      setDrafts({});
      invalidateMatrix();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Darsni yakunlash mutatsiyasi
  const completeMutation = useMutation({
    mutationFn: (lessonId: number) => completeLessonApi(lessonId),
    onSuccess: () => {
      toast.success('Dars yakunlangan deb belgilandi');
      invalidateMatrix();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Yangi modul yaratish mutatsiyasi (ADMIN)
  const generateModuleMutation = useMutation({
    mutationFn: () =>
      generateModuleLessonsApi(groupId, {
        startDate: newModuleStart || undefined,
        lessonsCount: Number(newModuleCount) || undefined,
      }),
    onSuccess: (created) => {
      toast.success(`${created.length} ta darsdan iborat yangi modul yaratildi`);
      setModuleModalOpen(false);
      setNewModuleStart('');
      if (created[0]?.moduleNumber) {
        setSelectedModule(created[0].moduleNumber);
      }
      invalidateMatrix();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Darsni ko'chirish / surish / bekor qilish mutatsiyasi (ADMIN)
  const rescheduleMutation = useMutation({
    mutationFn: () => {
      if (!activeLesson) throw new Error('Dars tanlanmagan');
      return rescheduleLessonApi(activeLesson.id, {
        mode: rescheduleMode,
        newDate: rescheduleMode === 'MOVE_DATE' ? rescheduleDate : undefined,
        reason: rescheduleReason.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Dars jadvali yangilandi');
      setRescheduleOpen(false);
      setRescheduleReason('');
      invalidateMatrix();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Dars mavzusini yangilash mutatsiyasi
  const topicMutation = useMutation({
    mutationFn: () => {
      if (!activeLesson) throw new Error('Dars tanlanmagan');
      return updateLessonTopicApi(activeLesson.id, { topic: topicValue });
    },
    onSuccess: () => {
      toast.success('Dars mavzusi yangilandi');
      setTopicModalOpen(false);
      invalidateMatrix();
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // Berilgan katakchaning joriy (draft yoki server) holatini qaytaradi
  const getCellState = (
    lessonId: number,
    studentId: number,
    serverRecords: Record<string, { status: AttendanceStatus; note: string | null }>,
  ): { status: AttendanceStatus | null; note: string | null; dirty: boolean } => {
    const draft = drafts[lessonId]?.[studentId];
    if (draft) {
      return { status: draft.status, note: draft.note || null, dirty: true };
    }
    const rec = serverRecords[String(lessonId)];
    if (rec) {
      return { status: rec.status, note: rec.note, dirty: false };
    }
    return { status: null, note: null, dirty: false };
  };

  // Katakchani bosganda statusni navbatdagi qiymatga o'tkazadi
  const cycleCellStatus = (
    lesson: MatrixLessonItem,
    studentId: number,
    currentStatus: AttendanceStatus | null,
    currentNote: string | null,
  ) => {
    setActiveLessonId(lesson.id);
    if (!canEditLesson(lesson)) return;
    const nextIdx = currentStatus ? (STATUS_CYCLE.indexOf(currentStatus) + 1) % STATUS_CYCLE.length : 0;
    const nextStatus = STATUS_CYCLE[nextIdx];
    setDrafts((prev) => ({
      ...prev,
      [lesson.id]: {
        ...(prev[lesson.id] ?? {}),
        [studentId]: {
          status: nextStatus,
          note: currentNote ?? '',
        },
      },
    }));
  };

  // Faol dars uchun barcha o'quvchilarni "Bor" qilib belgilaydi
  const markAllPresentForActive = () => {
    if (!matrix || !activeLesson || !canEditLesson(activeLesson)) return;
    const nextForLesson: Record<number, DraftCell> = { ...(drafts[activeLesson.id] ?? {}) };
    for (const student of matrix.students) {
      const existing = getCellState(activeLesson.id, student.studentId, student.records);
      nextForLesson[student.studentId] = {
        status: 'PRESENT',
        note: existing.note ?? '',
      };
    }
    setDrafts((prev) => ({ ...prev, [activeLesson.id]: nextForLesson }));
  };

  const dirtyCount = useMemo(
    () => Object.values(drafts).reduce((sum, m) => sum + Object.keys(m).length, 0),
    [drafts],
  );

  // Chap sidebar uchun filtrlangan guruhlar
  const filteredSidebarGroups = useMemo(() => {
    const all = groupsQuery.data?.content ?? [];
    const q = groupSearch.trim().toLowerCase();
    return all.filter((g: Group) => {
      if (groupFilter !== 'ALL' && g.status !== groupFilter) return false;
      if (q && !`${g.name} ${g.course.name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [groupsQuery.data, groupFilter, groupSearch]);

  const renderGroupSidebar = () => {
    if (!showGroupSidebar) return null;
    if (!sidebarOpen) {
      return (
        <div className="hidden lg:flex flex-col items-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSidebarOpen(true)}
            title="Guruhlar panelini ochish"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      );
    }

    return (
      <Card className="hidden lg:flex w-72 shrink-0 flex-col gap-3 p-3 self-start">
        <div className="flex items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={groupSearch}
              onChange={(e) => setGroupSearch(e.target.value)}
              placeholder="Guruh qidirish..."
              className="h-9 w-full rounded-control border border-border bg-sidebar pl-8 pr-2.5 text-xs text-text placeholder:text-muted focus:border-primary-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-border text-muted hover:bg-white/5 hover:text-text"
            title="Panelni yopish"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-control border border-border bg-sidebar p-1 text-xs">
          {(
            [
              { key: 'ALL', label: 'Barchasi' },
              { key: 'ACTIVE', label: 'Faol' },
              { key: 'FINISHED', label: 'Arxiv' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setGroupFilter(item.key)}
              className={cn(
                'rounded px-2 py-1.5 font-medium transition-colors',
                groupFilter === item.key
                  ? 'bg-primary-600 text-white font-semibold shadow-glow'
                  : 'text-muted hover:text-text',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="max-h-[540px] space-y-2 overflow-y-auto pr-0.5">
          {groupsQuery.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : filteredSidebarGroups.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted">Guruh topilmadi</p>
          ) : (
            filteredSidebarGroups.map((g) => {
              const isSelected = g.id === groupId;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGroup?.(g.id)}
                  className={cn(
                    'w-full rounded-card border p-3 text-left transition-all',
                    isSelected
                      ? 'border-blue-400/50 bg-primary-50 text-text shadow-glow'
                      : 'border-border bg-surface-2/40 hover:border-border-hover hover:bg-white/[0.03]',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-text">{g.name}</span>
                    <span
                      className={cn(
                        'shrink-0 text-[10px] font-bold uppercase tracking-wide',
                        g.status === 'ACTIVE'
                          ? 'text-emerald-400'
                          : 'text-muted',
                      )}
                    >
                      {g.status === 'ACTIVE' ? 'FAOL' : 'ARXIV'}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted">
                    {g.course.name}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>
    );
  };

  if (matrixQuery.isLoading) {
    return (
      <div className="flex gap-4">
        {renderGroupSidebar()}
        <div className="flex-1 space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (matrixQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(matrixQuery.error).message}
        onRetry={() => void matrixQuery.refetch()}
      />
    );
  }

  if (!matrix) return null;

  return (
    <div className="flex flex-col lg:flex-row gap-4">
      {renderGroupSidebar()}

      <div className="min-w-0 flex-1 space-y-4">
        {/* Mobil va planshet uchun tezkor guruh almashtirgich */}
        {showGroupSidebar && (groupsQuery.data?.content.length ?? 0) > 1 && onSelectGroup && (
          <div className="lg:hidden">
            <Select
              label="Guruhni almashtirish"
              value={String(groupId)}
              onChange={(e) => onSelectGroup(Number(e.target.value))}
              options={(groupsQuery.data?.content ?? []).map((g) => ({
                value: String(g.id),
                label: `${g.name} — ${g.course.name}`,
              }))}
            />
          </div>
        )}

        {/* Faol dars banneri (skrinshotdagi yuqori qism) */}
        <Card className="p-4">
          {activeLesson ? (
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-primary-50 text-2xl font-bold text-primary-600 ring-1 ring-inset ring-emerald-500/25 tabular-nums">
                  {activeLesson.lessonOrder}
                </div>
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-text">
                      {activeLesson.topic || `${activeLesson.lessonOrder}-dars (Mavzu kiritilmagan)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTopicValue(activeLesson.topic ?? '');
                        setTopicModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted hover:bg-white/10 hover:text-text"
                      title="Mavzuni tahrirlash"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <Badge variant={LESSON_STATUS_BADGE[activeLesson.status].variant}>
                      {LESSON_STATUS_BADGE[activeLesson.status].label}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-cyan" />
                      {matrix.teacherName}
                    </span>
                    {activeLesson.startTime && activeLesson.endTime && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatTime(activeLesson.startTime)} / {formatTime(activeLesson.endTime)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-medium text-text">
                      <Calendar className="h-3.5 w-3.5 text-primary-600" />
                      {formatLessonDateShort(activeLesson.lessonDate)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    disabled={activeLesson.status === 'COMPLETED'}
                    onClick={() => {
                      setRescheduleMode('SHIFT');
                      setRescheduleDate(activeLesson.lessonDate);
                      setRescheduleOpen(true);
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-control border border-rose-500/30 bg-danger-bg px-3.5 text-xs font-semibold text-danger hover:bg-rose-500/20 disabled:opacity-50 transition-colors"
                  >
                    <XCircle className="h-4 w-4" />
                    Darsni ko&apos;chirish / surish
                  </button>
                )}

                {(isTeacher || isAdmin) && activeLesson.status === 'SCHEDULED' && (
                  <button
                    type="button"
                    disabled={completeMutation.isPending}
                    onClick={() => completeMutation.mutate(activeLesson.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-control border border-emerald-500/30 bg-success-bg px-3.5 text-xs font-semibold text-success hover:bg-emerald-500/20 disabled:opacity-50 transition-colors"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Darsni yakunlash
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-text">
                  {matrix.groupName} — {selectedModule ?? matrix.currentModuleNumber}-modul
                </h3>
                <p className="text-xs text-muted">
                  Hali bu modul uchun darslar yaratilmagan.
                </p>
              </div>
              {isAdmin && (
                <Button size="sm" onClick={() => setModuleModalOpen(true)}>
                  <Sparkles className="h-4 w-4" />
                  Modul darslarini yaratish
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* Asosiy Matrix Jadval kartasi */}
        <Card className="p-0 overflow-hidden">
          {/* Jadval yuqori boshqaruv paneli: modul tanlash + yaratish + legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 bg-surface-2/60">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-44">
                <Select
                  value={String(matrix.currentModuleNumber)}
                  onChange={(e) => setSelectedModule(Number(e.target.value))}
                  options={matrix.availableModules.map((m) => ({
                    value: String(m),
                    label: `${m}-modul (${matrix.lessonsPerModule} dars)`,
                  }))}
                />
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-full bg-info-bg px-3 py-1 text-xs font-semibold text-info ring-1 ring-inset ring-sky-500/25 tabular-nums">
                Umumiy davomat: {matrix.overallAttendancePercent}%
              </div>

              {isAdmin && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setModuleModalOpen(true)}
                >
                  <CalendarPlus className="h-4 w-4" />
                  Yangi modul yaratish
                </Button>
              )}

              {matrix.lessons.length > 0 && matrix.students.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const headers = [
                      '#',
                      "O'quvchi",
                      'Telefon',
                      'Davomat %',
                      ...matrix.lessons.map(
                        (l) => `${l.lessonOrder}-dars (${formatLessonDateShort(l.lessonDate)})`,
                      ),
                    ];
                    const rows = matrix.students.map((st, idx) => [
                      idx + 1,
                      st.fullName,
                      st.phone,
                      `${st.attendancePercent}%`,
                      ...matrix.lessons.map((l) => {
                        if (l.status === 'CANCELLED') return 'Bekor';
                        const cell = getCellState(l.id, st.studentId, st.records);
                        return cell.status ? STATUS_LABEL_UZ[cell.status] : '-';
                      }),
                    ]);
                    downloadCsvFile(
                      `davomat_${matrix.groupName}_modul_${matrix.currentModuleNumber}.csv`,
                      headers,
                      rows,
                    );
                    toast.success('Davomat jadvali CSV faylga yuklandi');
                  }}
                >
                  <Download className="h-4 w-4" />
                  CSV
                </Button>
              )}
            </div>

            {/* Ranglar izohi (legend) */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-emerald-500" />
                Bor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-400" />
                Kech
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-rose-500" />
                Yo&apos;q
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-border bg-surface-2" />
                Belgilanmagan
              </span>
            </div>
          </div>

          {matrix.lessons.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Bu modulda darslar yo'q"
                description={
                  isAdmin
                    ? "Yuqoridagi 'Yangi modul yaratish' tugmasi orqali guruh jadvali asosida (yakshanba va bayramlarni tashlab) darslarni avtomatik yarating."
                    : 'Administrator hali bu modul darslarini yaratmagan.'
                }
              />
            </div>
          ) : matrix.students.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Guruhda faol o'quvchilar yo'q"
                description="O'quvchilar yozilgach davomat jadvali shu yerda ko'rinadi."
              />
            </div>
          ) : (
            <>
              {/* DESKTOP & TABLET: PDP/Modme 12-darsli Matrix Jadval */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-surface">
                      <th className="sticky left-0 z-20 min-w-[230px] bg-surface px-4 py-3 text-xs font-semibold text-muted border-r border-border">
                        O&apos;quvchi ({matrix.students.length})
                      </th>
                      <th className="w-16 px-3 py-3 text-center text-xs font-bold text-cyan tabular-nums border-r border-border">
                        {matrix.overallAttendancePercent}%
                      </th>
                      {matrix.lessons.map((lesson) => {
                        const isSelected = lesson.id === activeLessonId;
                        const isCancelled = lesson.status === 'CANCELLED';
                        return (
                          <th
                            key={lesson.id}
                            className={cn(
                              'min-w-[66px] px-1.5 py-2.5 text-center align-top transition-colors',
                              isSelected && 'bg-emerald-500/10',
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => setActiveLessonId(lesson.id)}
                              className="flex w-full flex-col items-center gap-0.5 rounded py-1 hover:bg-white/5"
                            >
                              <span
                                className={cn(
                                  'text-xs font-bold tabular-nums',
                                  isCancelled
                                    ? 'line-through text-danger'
                                    : isSelected
                                      ? 'text-primary-600'
                                      : 'text-text',
                                )}
                              >
                                {lesson.lessonOrder}
                              </span>
                              <span className="text-[10px] font-medium text-muted tabular-nums">
                                {formatLessonDateShort(lesson.lessonDate)}
                              </span>
                              {isSelected && (
                                <span className="mt-1 inline-flex h-4 w-7 items-center justify-end rounded-full bg-emerald-500 px-0.5 shadow-glow">
                                  <span className="h-3 w-3 rounded-full bg-slate-950" />
                                </span>
                              )}
                            </button>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {matrix.students.map((student, rowIdx) => (
                      <tr key={student.studentId} className="hover:bg-white/[0.02]">
                        <td className="sticky left-0 z-10 bg-surface px-4 py-2.5 border-r border-border">
                          <div className="flex items-center gap-2.5">
                            <span className="w-5 text-xs font-medium text-muted tabular-nums">
                              {rowIdx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-text">
                                {student.fullName}
                              </div>
                              <div className="text-[11px] text-muted tabular-nums">
                                {student.phone}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-2.5 text-center border-r border-border">
                          <span className="text-xs font-bold text-cyan tabular-nums">
                            {student.attendancePercent}%
                          </span>
                        </td>

                        {matrix.lessons.map((lesson) => {
                          const cell = getCellState(
                            lesson.id,
                            student.studentId,
                            student.records,
                          );
                          const editable = canEditLesson(lesson);
                          const isCancelled = lesson.status === 'CANCELLED';
                          const isFuture = lesson.lessonDate > todayIso;
                          const isSelected = lesson.id === activeLessonId;

                          let cellColor = 'bg-surface-2 text-muted border border-border';
                          if (isCancelled) {
                            cellColor = 'bg-danger-bg text-danger border border-dashed border-rose-500/40';
                          } else if (cell.status === 'PRESENT') {
                            cellColor = 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.22)]';
                          } else if (cell.status === 'LATE') {
                            cellColor = 'bg-amber-400 text-slate-950 hover:bg-amber-300';
                          } else if (cell.status === 'ABSENT') {
                            cellColor = 'bg-rose-500 text-white hover:bg-rose-400';
                          } else if (editable) {
                            cellColor = 'bg-surface-2 text-muted border border-border hover:border-border-hover hover:bg-white/10';
                          }

                          return (
                            <td
                              key={lesson.id}
                              className={cn(
                                'px-1.5 py-2 text-center',
                                isSelected && 'bg-emerald-500/5',
                              )}
                            >
                              <div className="group relative inline-flex items-center justify-center">
                                <button
                                  type="button"
                                  disabled={isCancelled}
                                  title={
                                    isCancelled
                                      ? 'Dars bekor qilingan'
                                      : isFuture
                                        ? `Kelajakdagi dars (${formatLessonDateShort(lesson.lessonDate)})`
                                        : cell.note
                                          ? `${cell.status ? STATUS_LABEL_UZ[cell.status] : 'Belgilanmagan'} — Izoh: ${cell.note}`
                                          : editable
                                            ? "Bosish: holatni o'zgartirish (o'ng tugma: izoh)"
                                            : cell.status
                                              ? STATUS_LABEL_UZ[cell.status]
                                              : 'Belgilanmagan'
                                  }
                                  onClick={() => {
                                    if (editable) {
                                      cycleCellStatus(
                                        lesson,
                                        student.studentId,
                                        cell.status,
                                        cell.note,
                                      );
                                    } else {
                                      setActiveLessonId(lesson.id);
                                      if (cell.status || cell.note) {
                                        setCellModal({
                                          lesson,
                                          studentId: student.studentId,
                                          studentName: student.fullName,
                                          status: cell.status ?? 'PRESENT',
                                          note: cell.note ?? '',
                                        });
                                      }
                                    }
                                  }}
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    if (!editable) return;
                                    setCellModal({
                                      lesson,
                                      studentId: student.studentId,
                                      studentName: student.fullName,
                                      status: cell.status ?? 'PRESENT',
                                      note: cell.note ?? '',
                                    });
                                  }}
                                  className={cn(
                                    'relative flex h-10 w-10 items-center justify-center rounded-lg text-[11px] font-bold transition-all',
                                    cellColor,
                                    cell.dirty && 'ring-2 ring-cyan ring-offset-1 ring-offset-surface',
                                    !editable && isFuture && 'opacity-55 cursor-default',
                                  )}
                                >
                                  {isCancelled ? '×' : cell.status === 'LATE' ? 'K' : ''}
                                  {cell.note && (
                                    <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-amber-200 ring-1 ring-amber-600" />
                                  )}
                                </button>

                                {editable && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCellModal({
                                        lesson,
                                        studentId: student.studentId,
                                        studentName: student.fullName,
                                        status: cell.status ?? 'PRESENT',
                                        note: cell.note ?? '',
                                      });
                                    }}
                                    className="absolute -bottom-1 -right-1 hidden h-4 w-4 items-center justify-center rounded-full bg-surface-2 text-text shadow border border-border group-hover:inline-flex hover:text-primary-600"
                                    title="Izoh yozish"
                                  >
                                    <MessageSquare className="h-2.5 w-2.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBIL (360px): Gorizontal dars chiplari + katta bosiladigan davomat kartalari */}
              <div className="md:hidden space-y-3 p-3">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {matrix.lessons.map((lesson) => {
                    const isSelected = lesson.id === activeLessonId;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setActiveLessonId(lesson.id)}
                        className={cn(
                          'shrink-0 rounded-control border px-3 py-2 text-left transition-colors tabular-nums',
                          isSelected
                            ? 'border-emerald-500/50 bg-primary-50 text-primary-600'
                            : 'border-border bg-surface-2/60 text-text',
                        )}
                      >
                        <div className="text-xs font-bold">{lesson.lessonOrder}-dars</div>
                        <div className="text-[11px] text-muted">
                          {formatLessonDateShort(lesson.lessonDate)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeLesson && (
                  <div className="space-y-2.5">
                    {matrix.students.map((student) => {
                      const cell = getCellState(
                        activeLesson.id,
                        student.studentId,
                        student.records,
                      );
                      const editable = canEditLesson(activeLesson);
                      return (
                        <div
                          key={student.studentId}
                          className="rounded-card border border-border bg-surface-2/40 p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-text">
                                {student.fullName}
                              </div>
                              <div className="text-xs text-muted tabular-nums">
                                {student.phone}
                              </div>
                            </div>
                            <Badge variant="info">{student.attendancePercent}%</Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceStatus[]).map((st) => {
                              const selected = cell.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={!editable}
                                  onClick={() => {
                                    if (!editable) return;
                                    setDrafts((prev) => ({
                                      ...prev,
                                      [activeLesson.id]: {
                                        ...(prev[activeLesson.id] ?? {}),
                                        [student.studentId]: {
                                          status: st,
                                          note: cell.note ?? '',
                                        },
                                      },
                                    }));
                                  }}
                                  className={cn(
                                    'h-11 rounded-control border text-xs font-semibold transition-colors',
                                    selected && st === 'PRESENT' && 'border-emerald-400 bg-emerald-500 text-slate-950',
                                    selected && st === 'LATE' && 'border-amber-300 bg-amber-400 text-slate-950',
                                    selected && st === 'ABSENT' && 'border-rose-400 bg-rose-500 text-white',
                                    !selected && 'border-border bg-sidebar text-text',
                                    !editable && 'opacity-60',
                                  )}
                                >
                                  {STATUS_LABEL_UZ[st]}
                                </button>
                              );
                            })}
                          </div>

                          {(editable || cell.note) && (
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() =>
                                setCellModal({
                                  lesson: activeLesson,
                                  studentId: student.studentId,
                                  studentName: student.fullName,
                                  status: cell.status ?? 'PRESENT',
                                  note: cell.note ?? '',
                                })
                              }
                              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-primary-600"
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              {cell.note ? `Izoh: ${cell.note}` : "Izoh qo'shish"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Jadval pastki amallar paneli (Saqlash / Hammasini Bor qilish) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-2/60 px-4 py-3">
                <div className="text-xs text-muted">
                  {isTeacher ? (
                    activeLesson && canEditLesson(activeLesson) ? (
                      <span>
                        Katakchani bosing: <strong className="text-text">Bor → Kech → Yo&apos;q</strong>
                        {dirtyCount > 0 && (
                          <span className="ml-2 font-semibold text-primary-600">
                            ({dirtyCount} ta o&apos;zgarish saqlanmagan)
                          </span>
                        )}
                      </span>
                    ) : (
                      <span>
                        Kelajakdagi yoki bekor qilingan darsga davomat belgilanmaydi.
                      </span>
                    )
                  ) : (
                    <span>
                      Admin ko&apos;rish va jadval surish rejimi (davomatni o&apos;qituvchi belgilaydi).
                    </span>
                  )}
                </div>

                {isTeacher && (
                  <div className="flex flex-wrap items-center gap-2">
                    {activeLesson && canEditLesson(activeLesson) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={markAllPresentForActive}
                      >
                        <CheckCheck className="h-4 w-4" />
                        Hammasini Bor
                      </Button>
                    )}

                    {dirtyCount > 0 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setDrafts({})}
                      >
                        <RotateCcw className="h-4 w-4" />
                        Bekor qilish
                      </Button>
                    )}

                    <Button
                      size="sm"
                      disabled={dirtyCount === 0}
                      loading={saveAttendanceMutation.isPending}
                      onClick={() => saveAttendanceMutation.mutate()}
                    >
                      <Save className="h-4 w-4" />
                      Saqlash ({dirtyCount})
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Izoh va aniq holat tanlash modali */}
      <Modal
        open={Boolean(cellModal)}
        onOpenChange={(open) => {
          if (!open) setCellModal(null);
        }}
        title={cellModal ? `${cellModal.studentName} — ${cellModal.lesson.lessonOrder}-dars` : 'Izoh'}
        description={cellModal ? formatLessonDateShort(cellModal.lesson.lessonDate) : undefined}
        footer={
          cellModal && canEditLesson(cellModal.lesson) ? (
            <>
              <Button variant="secondary" onClick={() => setCellModal(null)}>
                Yopish
              </Button>
              <Button
                onClick={() => {
                  setDrafts((prev) => ({
                    ...prev,
                    [cellModal.lesson.id]: {
                      ...(prev[cellModal.lesson.id] ?? {}),
                      [cellModal.studentId]: {
                        status: cellModal.status,
                        note: cellModal.note,
                      },
                    },
                  }));
                  setCellModal(null);
                }}
              >
                <Check className="h-4 w-4" />
                Qo&apos;llash
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setCellModal(null)}>
              Yopish
            </Button>
          )
        }
      >
        {cellModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={!canEditLesson(cellModal.lesson)}
                  onClick={() => setCellModal({ ...cellModal, status: st })}
                  className={cn(
                    'h-10 rounded-control border text-xs font-semibold transition-colors',
                    cellModal.status === st && st === 'PRESENT' && 'border-emerald-400 bg-emerald-500 text-slate-950',
                    cellModal.status === st && st === 'LATE' && 'border-amber-300 bg-amber-400 text-slate-950',
                    cellModal.status === st && st === 'ABSENT' && 'border-rose-400 bg-rose-500 text-white',
                    cellModal.status !== st && 'border-border bg-surface-2/60 text-text hover:border-border-hover',
                  )}
                >
                  {STATUS_LABEL_UZ[st]}
                </button>
              ))}
            </div>
            <Input
              label="Izoh (ixtiyoriy)"
              disabled={!canEditLesson(cellModal.lesson)}
              placeholder="Masalan: 10 daqiqa kechikdi yoki sababli"
              value={cellModal.note}
              onChange={(e) => setCellModal({ ...cellModal, note: e.target.value })}
            />
          </div>
        )}
      </Modal>

      {/* Yangi modul yaratish modali (ADMIN) */}
      <Modal
        open={moduleModalOpen}
        onOpenChange={setModuleModalOpen}
        title="Yangi modul darslarini yaratish"
        description="Guruh jadvali asosida ketma-ket darslar yaratiladi. Yakshanba va markaz bayram kunlari avtomatik tashlab o'tiladi."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModuleModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              loading={generateModuleMutation.isPending}
              onClick={() => generateModuleMutation.mutate()}
            >
              <Sparkles className="h-4 w-4" />
              Modul yaratish
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-text">Moduldagi darslar soni</span>
            <div className="flex flex-wrap gap-2">
              {[8, 12, 20].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNewModuleCount(String(preset))}
                  className={cn(
                    'rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors',
                    Number(newModuleCount) === preset
                      ? 'border-blue-400/50 bg-primary-50 text-sky-300'
                      : 'border-border bg-surface-2/60 text-text hover:border-border-hover',
                  )}
                >
                  {preset} ta dars
                </button>
              ))}
            </div>
          </div>

          <Input
            type="number"
            min={1}
            max={60}
            label="Darslar soni (ixtiyoriy o'zgartirish)"
            value={newModuleCount}
            onChange={(e) => setNewModuleCount(e.target.value)}
          />

          <Input
            type="date"
            label="Boshlanish sanasi (ixtiyoriy)"
            helperText="Bo'sh qoldirilsa oxirgi darsdan keyingi jadval kunidan avtomatik boshlanadi."
            value={newModuleStart}
            onChange={(e) => setNewModuleStart(e.target.value)}
          />
        </div>
      </Modal>

      {/* Darsni ko'chirish / surish / bekor qilish modali (ADMIN) */}
      <Modal
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        title={
          activeLesson
            ? `${activeLesson.lessonOrder}-darsni ko'chirish yoki bekor qilish`
            : "Darsni ko'chirish"
        }
        description={
          activeLesson
            ? `Joriy sana: ${formatLessonDateShort(activeLesson.lessonDate)}`
            : undefined
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setRescheduleOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              variant={rescheduleMode === 'CANCEL' ? 'danger' : 'primary'}
              loading={rescheduleMutation.isPending}
              onClick={() => rescheduleMutation.mutate()}
            >
              Tasdiqlash
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            {(
              [
                {
                  mode: 'SHIFT' as RescheduleMode,
                  title: 'Keyingi jadval kuniga surish (Tavsiya etiladi)',
                  desc: "Shu dars va moduldagi keyingi barcha rejalashtirilgan darslar navbatdagi jadval kuniga suriladi (bayram va yakshanbalar tashlab o'tiladi).",
                },
                {
                  mode: 'MOVE_DATE' as RescheduleMode,
                  title: "Faqat shu darsni boshqa sanaga ko'chirish",
                  desc: "Moduldagi boshqa darslar joyida qoladi, faqat tanlangan dars sanasi o'zgaradi.",
                },
                {
                  mode: 'CANCEL' as RescheduleMode,
                  title: 'Darsni bekor qilish',
                  desc: 'Dars bekor qilingan (CANCELLED) holatga o‘tadi, keyingi darslar surilmaydi.',
                },
              ]
            ).map((opt) => (
              <label
                key={opt.mode}
                className={cn(
                  'block cursor-pointer rounded-card border p-3 transition-colors',
                  rescheduleMode === opt.mode
                    ? 'border-blue-400/50 bg-primary-50'
                    : 'border-border bg-surface-2/50 hover:border-border-hover',
                )}
              >
                <input
                  type="radio"
                  name="reschedule-mode"
                  checked={rescheduleMode === opt.mode}
                  onChange={() => setRescheduleMode(opt.mode)}
                  className="sr-only"
                />
                <div className="text-sm font-semibold text-text">{opt.title}</div>
                <div className="mt-0.5 text-xs text-muted">{opt.desc}</div>
              </label>
            ))}
          </div>

          {rescheduleMode === 'MOVE_DATE' && (
            <Input
              type="date"
              label="Yangi dars sanasi"
              required
              value={rescheduleDate}
              onChange={(e) => setRescheduleDate(e.target.value)}
            />
          )}

          <Input
            label="Sabab (ixtiyoriy)"
            placeholder="Masalan: Bayram munosabati bilan yoki ustoz ta'tili"
            value={rescheduleReason}
            onChange={(e) => setRescheduleReason(e.target.value)}
          />
        </div>
      </Modal>

      {/* Dars mavzusini tahrirlash modali */}
      <Modal
        open={topicModalOpen}
        onOpenChange={setTopicModalOpen}
        title="Dars mavzusini tahrirlash"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTopicModalOpen(false)}>
              Bekor qilish
            </Button>
            <Button loading={topicMutation.isPending} onClick={() => topicMutation.mutate()}>
              Saqlash
            </Button>
          </>
        }
      >
        <Input
          label="Dars mavzusi"
          placeholder="Masalan: AMALIYOT: REST Controller"
          value={topicValue}
          onChange={(e) => setTopicValue(e.target.value)}
        />
      </Modal>
    </div>
  );
}
