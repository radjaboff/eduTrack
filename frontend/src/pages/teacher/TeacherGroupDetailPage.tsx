import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, CalendarPlus, ClipboardPlus, Info, Save } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { createAssignmentApi, listGroupAssignmentsApi } from '@/api/assignments.api';
import { getStudentAttendanceApi } from '@/api/attendance.api';
import { listGroupStudentsApi } from '@/api/enrollments.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { getStudentGradesApi, gradeExamApi } from '@/api/grades.api';
import { getGroupByIdApi } from '@/api/groups.api';
import { createLessonApi, listGroupLessonsApi } from '@/api/lessons.api';
import type { Enrollment } from '@/api/types';
import { Drawer } from '@/components/shared/Drawer';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { AttendanceStatusBadge, GroupStatusBadge } from '@/components/shared/StatusBadge';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { MatrixAttendanceView } from '@/features/attendance/MatrixAttendanceView';
import { GroupMaterialsTab } from '@/features/materials/GroupMaterialsTab';
import { GroupStatisticsTab } from '@/features/reports/GroupStatisticsTab';
import { GRADE_KIND_LABELS } from '@/lib/enums';
import {
  formatDate,
  formatDateTime,
  formatPercent,
  formatPhone,
  formatScore,
  tashkentDateTimeToUtcIso,
} from '@/lib/format';

// Dars qo'shish formasi sxemasi
const createLessonSchema = z.object({
  lessonDate: z.string().min(1, 'Dars sanasi kiritilishi shart'),
  topic: z.string().trim().max(255, 'Mavzu 255 belgidan oshmasligi kerak').optional(),
});
type CreateLessonValues = z.infer<typeof createLessonSchema>;

// Vazifa berish formasi sxemasi (CreateAssignmentRequest.java asosida)
const createAssignmentSchema = z.object({
  title: z.string().trim().min(1, 'Sarlavha kiritilishi shart').max(200),
  description: z.string().trim().max(4000).optional(),
  deadlineLocal: z
    .string()
    .min(1, 'Muddat kiritilishi shart')
    .refine(
      (val) => new Date(tashkentDateTimeToUtcIso(val)).getTime() > Date.now(),
      "Muddat kelajakda bo'lishi kerak",
    ),
  maxScore: z.coerce
    .number({ invalid_type_error: "Son bo'lishi kerak" })
    .min(0.01, "Maksimal ball 0 dan katta bo'lishi kerak")
    .max(1000, 'Maksimal ball 1000 dan oshmasligi kerak'),
  weight: z.coerce
    .number({ invalid_type_error: "Son bo'lishi kerak" })
    .min(0.01, "Vazn 0 dan katta bo'lishi kerak")
    .max(10, 'Vazn 10 dan oshmasligi kerak'),
});
type CreateAssignmentValues = z.infer<typeof createAssignmentSchema>;

// Imtihon bahosi uchun bir qator qiymatlari
interface ExamRowInput {
  score: string;
  comment: string;
}

// T-03 va T-06: O'qituvchining guruh sahifasi (O'quvchilar, Darslar, Vazifalar, Imtihon baholari, Materiallar, Statistika)
export function TeacherGroupDetailPage() {
  const { id } = useParams();
  const groupId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();

  // O'quvchi tafsilotlari Drawer holati
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);

  // Dars va vazifa modallari
  const [addLessonOpen, setAddLessonOpen] = useState(false);
  const [addAssignmentOpen, setAddAssignmentOpen] = useState(false);

  // T-06 Imtihon baholari holati
  const [examTitle, setExamTitle] = useState('');
  const [examMaxScore, setExamMaxScore] = useState('100');
  const [examWeight, setExamWeight] = useState('1');
  const [examInputs, setExamInputs] = useState<Record<number, ExamRowInput>>({});
  const [examErrors, setExamErrors] = useState<Record<number, string>>({});
  const [examFormError, setExamFormError] = useState<string | null>(null);

  const groupQuery = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => getGroupByIdApi(groupId),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const studentsQuery = useQuery({
    queryKey: ['group-students', groupId],
    queryFn: () => listGroupStudentsApi(groupId),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const lessonsQuery = useQuery({
    queryKey: ['group-lessons', groupId],
    queryFn: () => listGroupLessonsApi(groupId, { size: 50 }),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const assignmentsQuery = useQuery({
    queryKey: ['group-assignments', groupId],
    queryFn: () => listGroupAssignmentsApi(groupId, { size: 50 }),
    enabled: Number.isFinite(groupId) && groupId > 0 && hasFeature('ASSIGNMENTS'),
  });

  const drawerAttendanceQuery = useQuery({
    queryKey: ['student-attendance', selectedEnrollment?.student.id, { groupId }],
    queryFn: () => getStudentAttendanceApi(selectedEnrollment!.student.id, { groupId }),
    enabled: Boolean(selectedEnrollment),
  });

  const drawerGradesQuery = useQuery({
    queryKey: ['student-grades', selectedEnrollment?.student.id, { groupId }],
    queryFn: () => getStudentGradesApi(selectedEnrollment!.student.id, groupId),
    enabled: Boolean(selectedEnrollment) && hasFeature('GRADES'),
  });

  const lessonForm = useForm<CreateLessonValues>({
    resolver: zodResolver(createLessonSchema),
    defaultValues: { lessonDate: '', topic: '' },
  });

  const createLessonMutation = useMutation({
    mutationFn: (values: CreateLessonValues) =>
      createLessonApi(groupId, {
        lessonDate: values.lessonDate,
        topic: values.topic?.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Dars yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['group-lessons', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      lessonForm.reset();
      setAddLessonOpen(false);
    },
    onError: (err) => handleFormApiError(err, lessonForm.setError),
  });

  const assignmentForm = useForm<CreateAssignmentValues>({
    resolver: zodResolver(createAssignmentSchema),
    mode: 'onBlur',
    defaultValues: { title: '', description: '', deadlineLocal: '', maxScore: 100, weight: 1 },
  });

  const createAssignmentMutation = useMutation({
    mutationFn: (values: CreateAssignmentValues) =>
      createAssignmentApi(groupId, {
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        deadline: tashkentDateTimeToUtcIso(values.deadlineLocal),
        maxScore: values.maxScore,
        weight: values.weight,
      }),
    onSuccess: () => {
      toast.success('Vazifa yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['group-assignments', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      assignmentForm.reset();
      setAddAssignmentOpen(false);
    },
    onError: (err) => handleFormApiError(err, assignmentForm.setError),
  });

  const examMutation = useMutation({
    mutationFn: (payload: {
      title: string;
      maxScore: number;
      weight: number;
      records: { studentId: number; score: number; comment?: string }[];
    }) => gradeExamApi(groupId, payload),
    onSuccess: () => {
      toast.success('Imtihon baholari saqlandi');
      void queryClient.invalidateQueries({ queryKey: ['student-grades'] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setExamInputs({});
      setExamErrors({});
      setExamFormError(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  // T-06: Imtihon baholarini tekshirib, faqat ball kiritilgan qatorlarni yuboradi
  const handleExamSubmit = () => {
    setExamFormError(null);
    const trimmedTitle = examTitle.trim();
    const maxVal = Number(examMaxScore);
    const weightVal = Number(examWeight || '1');

    if (!trimmedTitle) {
      setExamFormError('Imtihon nomi kiritilishi shart');
      return;
    }
    if (!Number.isFinite(maxVal) || maxVal <= 0 || maxVal > 1000) {
      setExamFormError("Maksimal ball 0,01 dan 1000 gacha bo'lishi kerak");
      return;
    }
    if (!Number.isFinite(weightVal) || weightVal <= 0 || weightVal > 10) {
      setExamFormError("Vazn 0,01 dan 10 gacha bo'lishi kerak");
      return;
    }

    const rowErrs: Record<number, string> = {};
    const records: { studentId: number; score: number; comment?: string }[] = [];

    for (const enr of studentsQuery.data ?? []) {
      const entry = examInputs[enr.student.id];
      if (!entry || entry.score.trim() === '') continue;

      const numericScore = Number(entry.score);
      if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > maxVal) {
        rowErrs[enr.student.id] = `Ball 0 dan ${maxVal} gacha bo'lishi kerak`;
        continue;
      }
      records.push({
        studentId: enr.student.id,
        score: numericScore,
        comment: entry.comment.trim() || undefined,
      });
    }

    setExamErrors(rowErrs);
    if (Object.keys(rowErrs).length > 0) return;

    if (records.length === 0) {
      setExamFormError("Kamida bitta o'quvchi uchun ball kiriting");
      return;
    }

    examMutation.mutate({
      title: trimmedTitle,
      maxScore: maxVal,
      weight: weightVal,
      records,
    });
  };

  if (groupQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (groupQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(groupQuery.error).message}
        onRetry={() => void groupQuery.refetch()}
      />
    );
  }

  const group = groupQuery.data;
  if (!group) return null;

  const tabItems: TabItem[] = [
    {
      key: 'jadval',
      label: 'Jadval (Davomat)',
      content: (
        <MatrixAttendanceView
          groupId={group.id}
          role="TEACHER"
          showGroupSidebar
          onSelectGroup={(nextGroupId) => navigate(`/teacher/groups/${nextGroupId}`)}
        />
      ),
    },
    {
      key: 'oquvchilar',
      label: `O'quvchilar (${group.enrolledCount})`,
      content: studentsQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : studentsQuery.isError ? (
        <ErrorState
          message={parseApiError(studentsQuery.error).message}
          onRetry={() => void studentsQuery.refetch()}
        />
      ) : (studentsQuery.data?.length ?? 0) === 0 ? (
        <EmptyState title="Guruhda hali o'quvchilar yo'q" />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-border">
            {studentsQuery.data!.map((enr) => {
              const [first = '', last = ''] = enr.student.fullName.split(' ');
              return (
                <button
                  key={enr.id}
                  type="button"
                  onClick={() => setSelectedEnrollment(enr)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar id={enr.student.id} firstName={first} lastName={last} size="sm" />
                    <div>
                      <div className="text-sm font-medium text-text">{enr.student.fullName}</div>
                      <div className="text-xs text-muted tabular-nums">
                        {formatPhone(enr.student.phone)}
                      </div>
                    </div>
                  </div>
                  <Badge variant="info">Natijalar</Badge>
                </button>
              );
            })}
          </div>
        </Card>
      ),
    },
    {
      key: 'darslar',
      label: 'Darslar',
      content: (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setAddLessonOpen(true)}>
              <CalendarPlus className="h-4 w-4" />
              Dars qo'shish
            </Button>
          </div>

          {lessonsQuery.isLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : lessonsQuery.isError ? (
            <ErrorState
              message={parseApiError(lessonsQuery.error).message}
              onRetry={() => void lessonsQuery.refetch()}
            />
          ) : (lessonsQuery.data?.content.length ?? 0) === 0 ? (
            <EmptyState
              title="Hali darslar yo'q"
              description="Bugungi yoki o'tgan darsni qo'shib davomat belgilang."
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {lessonsQuery.data!.content.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <div className="text-sm font-medium text-text">
                        {lesson.topic || 'Mavzu kiritilmagan'}
                      </div>
                      <div className="text-xs text-muted tabular-nums">
                        {formatDate(lesson.lessonDate)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate(`/teacher/lessons/${lesson.id}/attendance`, {
                          state: {
                            groupId: group.id,
                            groupName: group.name,
                            lessonDate: lesson.lessonDate,
                            topic: lesson.topic,
                          },
                        })
                      }
                    >
                      <CalendarCheck className="h-4 w-4" />
                      Davomat
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ),
    },
    {
      key: 'vazifalar',
      label: 'Vazifalar',
      content: !hasFeature('ASSIGNMENTS') ? (
        <FeatureDisabledState />
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setAddAssignmentOpen(true)}>
              <ClipboardPlus className="h-4 w-4" />
              Vazifa berish
            </Button>
          </div>

          {assignmentsQuery.isLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : assignmentsQuery.isError ? (
            <ErrorState
              message={parseApiError(assignmentsQuery.error).message}
              onRetry={() => void assignmentsQuery.refetch()}
            />
          ) : (assignmentsQuery.data?.content.length ?? 0) === 0 ? (
            <EmptyState
              title="Hali vazifalar berilmagan"
              description="O'quvchilarga yangi uy vazifasi bering."
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {assignmentsQuery.data!.content.map((asg) => (
                  <button
                    key={asg.id}
                    type="button"
                    onClick={() => navigate(`/teacher/assignments/${asg.id}`)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-text">{asg.title}</div>
                      <div className="text-xs text-muted tabular-nums">
                        Muddat: {formatDateTime(asg.deadline)} · Maksimal: {formatScore(asg.maxScore)} ball
                      </div>
                    </div>
                    <Badge variant={asg.deadlinePassed ? 'danger' : 'info'}>
                      {asg.deadlinePassed ? "Muddat o'tgan" : 'Tekshirish'}
                    </Badge>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      ),
    },
    {
      key: 'imtihon',
      label: 'Imtihon baholari',
      content: !hasFeature('GRADES') ? (
        <FeatureDisabledState />
      ) : (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-control border border-sky-500/30 bg-info-bg p-3 text-xs text-info">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Shu nom bilan qayta yuborsangiz baholar yangilanadi</span>
          </div>

          <Card className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <Input
                  label="Imtihon nomi"
                  required
                  placeholder="Masalan: Oraliq nazorat"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                />
              </div>
              <Input
                type="number"
                min={0.01}
                max={1000}
                step="0.01"
                label="Maksimal ball"
                required
                value={examMaxScore}
                onChange={(e) => setExamMaxScore(e.target.value)}
              />
              <Input
                type="number"
                min={0.01}
                max={10}
                step="0.1"
                label="Vazn"
                value={examWeight}
                onChange={(e) => setExamWeight(e.target.value)}
              />
            </div>

            {examFormError && (
              <p className="text-xs text-danger" role="alert">
                {examFormError}
              </p>
            )}

            {studentsQuery.isLoading ? (
              <Skeleton className="h-36 w-full" />
            ) : (studentsQuery.data?.length ?? 0) === 0 ? (
              <EmptyState title="Guruhda o'quvchilar yo'q" />
            ) : (
              <div className="divide-y divide-border rounded-card border border-border">
                {studentsQuery.data!.map((enr) => {
                  const rowVal = examInputs[enr.student.id] ?? { score: '', comment: '' };
                  const rowErr = examErrors[enr.student.id];
                  return (
                    <div
                      key={enr.student.id}
                      className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-12 sm:items-start"
                    >
                      <div className="sm:col-span-4 pt-1">
                        <div className="text-sm font-medium text-text">{enr.student.fullName}</div>
                      </div>
                      <div className="sm:col-span-3">
                        <Input
                          type="number"
                          min={0}
                          step="0.5"
                          placeholder={`0–${examMaxScore || '100'}`}
                          aria-label={`${enr.student.fullName} bali`}
                          value={rowVal.score}
                          error={rowErr}
                          onChange={(e) => {
                            setExamInputs((prev) => ({
                              ...prev,
                              [enr.student.id]: { ...rowVal, score: e.target.value },
                            }));
                            if (rowErr) {
                              setExamErrors((prev) => {
                                const next = { ...prev };
                                delete next[enr.student.id];
                                return next;
                              });
                            }
                          }}
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <Input
                          placeholder="Izoh (ixtiyoriy)"
                          aria-label={`${enr.student.fullName} izohi`}
                          value={rowVal.comment}
                          onChange={(e) =>
                            setExamInputs((prev) => ({
                              ...prev,
                              [enr.student.id]: { ...rowVal, comment: e.target.value },
                            }))
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end">
              <Button loading={examMutation.isPending} onClick={handleExamSubmit}>
                <Save className="h-4 w-4" />
                Baholarni saqlash
              </Button>
            </div>
          </Card>
        </div>
      ),
    },
    {
      key: 'materiallar',
      label: 'Materiallar',
      content: <GroupMaterialsTab groupId={groupId} canUpload canDelete />,
    },
    {
      key: 'statistika',
      label: 'Statistika',
      content: <GroupStatisticsTab groupId={groupId} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={group.name}
        description={`${group.course.name} · O'rinlar: ${group.enrolledCount}/${group.maxStudents}`}
        backTo="/teacher/groups"
        backLabel="Guruhlarim"
        actions={<GroupStatusBadge status={group.status} />}
      />

      <Tabs items={tabItems} defaultTab="oquvchilar" />

      {/* O'quvchi davomat va baholari Drawer'i */}
      <Drawer
        open={Boolean(selectedEnrollment)}
        onOpenChange={(open) => {
          if (!open) setSelectedEnrollment(null);
        }}
        title={selectedEnrollment?.student.fullName ?? "O'quvchi"}
        description="Ushbu guruh bo'yicha davomat va baholar"
      >
        {selectedEnrollment && (
          <div className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text">Davomat</h3>
              {drawerAttendanceQuery.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : drawerAttendanceQuery.data ? (
                <Card className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Foiz</span>
                    <span className="font-semibold tabular-nums">
                      {formatPercent(drawerAttendanceQuery.data.percent)}
                    </span>
                  </div>
                  <ProgressBar value={drawerAttendanceQuery.data.percent} />
                  <div className="flex gap-3 text-xs text-muted tabular-nums">
                    <span>Bor: {drawerAttendanceQuery.data.presentCount}</span>
                    <span>Kech: {drawerAttendanceQuery.data.lateCount}</span>
                    <span>Yo'q: {drawerAttendanceQuery.data.absentCount}</span>
                  </div>
                  {drawerAttendanceQuery.data.records.slice(0, 5).map((r) => (
                    <div
                      key={r.lessonId}
                      className="flex items-center justify-between border-t border-border pt-2 text-xs"
                    >
                      <span className="tabular-nums">{formatDate(r.lessonDate)}</span>
                      <AttendanceStatusBadge status={r.status} />
                    </div>
                  ))}
                </Card>
              ) : null}
            </div>

            {hasFeature('GRADES') && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-text">Baholar</h3>
                {drawerGradesQuery.isLoading ? (
                  <Skeleton className="h-24 w-full" />
                ) : drawerGradesQuery.data ? (
                  <Card className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted">O'rtacha baho</span>
                      <span className="font-semibold tabular-nums">
                        {formatPercent(drawerGradesQuery.data.averagePercent)}
                      </span>
                    </div>
                    <ProgressBar value={drawerGradesQuery.data.averagePercent} />
                    {drawerGradesQuery.data.grades.length === 0 ? (
                      <p className="text-xs text-muted">Hali baholar yo'q</p>
                    ) : (
                      drawerGradesQuery.data.grades.map((g) => (
                        <div
                          key={g.id}
                          className="flex items-center justify-between border-t border-border pt-2 text-xs"
                        >
                          <div>
                            <div className="font-medium text-text">{g.title}</div>
                            <div className="text-muted">{GRADE_KIND_LABELS[g.kind]}</div>
                          </div>
                          <span className="font-semibold tabular-nums">
                            {formatScore(g.score)} / {formatScore(g.maxScore)}
                          </span>
                        </div>
                      ))
                    )}
                  </Card>
                ) : null}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Dars qo'shish modali */}
      <Modal
        open={addLessonOpen}
        onOpenChange={setAddLessonOpen}
        title="Yangi dars yaratish"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddLessonOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" form="teacher-lesson-form" loading={createLessonMutation.isPending}>
              Yaratish
            </Button>
          </>
        }
      >
        <form
          id="teacher-lesson-form"
          onSubmit={lessonForm.handleSubmit((v) => createLessonMutation.mutate(v))}
          noValidate
          className="space-y-4"
        >
          <Input
            type="date"
            label="Dars sanasi"
            required
            error={lessonForm.formState.errors.lessonDate?.message}
            {...lessonForm.register('lessonDate')}
          />
          <Input
            label="Mavzu"
            placeholder="Masalan: REST API va Validatsiya"
            error={lessonForm.formState.errors.topic?.message}
            {...lessonForm.register('topic')}
          />
        </form>
      </Modal>

      {/* Vazifa berish modali */}
      <Modal
        open={addAssignmentOpen}
        onOpenChange={setAddAssignmentOpen}
        title="Yangi vazifa berish"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddAssignmentOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              type="submit"
              form="teacher-assignment-form"
              loading={createAssignmentMutation.isPending}
            >
              Yaratish
            </Button>
          </>
        }
      >
        <form
          id="teacher-assignment-form"
          onSubmit={assignmentForm.handleSubmit((v) => createAssignmentMutation.mutate(v))}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Sarlavha"
            required
            placeholder="Masalan: Spring Security JWT amaliyoti"
            error={assignmentForm.formState.errors.title?.message}
            {...assignmentForm.register('title')}
          />
          <div className="space-y-1.5">
            <label htmlFor="asg-desc" className="block text-sm font-medium text-text">
              Tavsif
            </label>
            <textarea
              id="asg-desc"
              rows={3}
              placeholder="Vazifa shartlari..."
              className="w-full rounded-control border border-border bg-sidebar p-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
              {...assignmentForm.register('description')}
            />
          </div>
          <Input
            type="datetime-local"
            label="Muddat (Toshkent vaqti)"
            required
            error={assignmentForm.formState.errors.deadlineLocal?.message}
            {...assignmentForm.register('deadlineLocal')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              type="number"
              min={0.01}
              max={1000}
              step="0.01"
              label="Maksimal ball"
              required
              error={assignmentForm.formState.errors.maxScore?.message}
              {...assignmentForm.register('maxScore')}
            />
            <Input
              type="number"
              min={0.01}
              max={10}
              step="0.1"
              label="Vazn"
              error={assignmentForm.formState.errors.weight?.message}
              {...assignmentForm.register('weight')}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
