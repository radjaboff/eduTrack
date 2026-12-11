import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRightLeft,
  CalendarPlus,
  Download,
  Plus,
  Sparkles,
  UserMinus,
} from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  listAssignmentSubmissionsApi,
  listGroupAssignmentsApi,
} from '@/api/assignments.api';
import { getLessonAttendanceApi } from '@/api/attendance.api';
import {
  enrollStudentApi,
  leaveEnrollmentApi,
  listGroupStudentsApi,
  transferEnrollmentApi,
} from '@/api/enrollments.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { getGroupByIdApi, listGroupsApi, updateGroupApi } from '@/api/groups.api';
import { createLessonApi, generateLessonsApi, listGroupLessonsApi } from '@/api/lessons.api';
import type { Assignment, Enrollment, GroupStatus, Lesson, ScheduleSlot } from '@/api/types';
import { listUsersApi } from '@/api/users.api';
import { Combobox } from '@/components/shared/Combobox';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { ScheduleEditor } from '@/components/shared/ScheduleEditor';
import { validateScheduleSlots } from '@/components/shared/scheduleValidation';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import {
  AttendanceStatusBadge,
  EnrollmentStatusBadge,
  GroupStatusBadge,
} from '@/components/shared/StatusBadge';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { MatrixAttendanceView } from '@/features/attendance/MatrixAttendanceView';
import { useUnsavedChangesWarning } from '@/lib/useUnsavedChangesWarning';
import { GroupMaterialsTab } from '@/features/materials/GroupMaterialsTab';
import { GroupStatisticsTab } from '@/features/reports/GroupStatisticsTab';
import { formatDate, formatDateTime, formatFileSize, formatPhone, formatScore } from '@/lib/format';

// Guruhni tahrirlash formasi sxemasi (UpdateGroupRequest.java asosida)
const updateGroupSchema = z.object({
  teacherId: z.coerce.number().min(1, "O'qituvchi tanlanishi shart"),
  name: z.string().trim().min(1, 'Guruh nomi kiritilishi shart').max(100),
  startDate: z.string().min(1, 'Boshlanish sanasi kiritilishi shart'),
  endDate: z.string().optional(),
  maxStudents: z.coerce.number().int().min(1).max(200),
  lessonsPerModule: z.coerce.number().int().min(1).max(60),
  status: z.enum(['ACTIVE', 'FINISHED']),
});
type UpdateGroupValues = z.infer<typeof updateGroupSchema>;

// Dars qo'shish formasi sxemasi
const createLessonSchema = z.object({
  lessonDate: z.string().min(1, 'Dars sanasi kiritilishi shart'),
  topic: z.string().trim().max(255).optional(),
});
type CreateLessonValues = z.infer<typeof createLessonSchema>;

// Jadvaldan darslarni avtomatik generatsiya qilish sxemasi
const generateLessonsSchema = z
  .object({
    from: z.string().min(1, 'Boshlanish sanasi kiritilishi shart'),
    to: z.string().min(1, 'Tugash sanasi kiritilishi shart'),
  })
  .refine((v) => v.from <= v.to, {
    message: 'Boshlanish sanasi tugash sanasidan oldin bo‘lishi kerak',
    path: ['to'],
  });
type GenerateLessonsValues = z.infer<typeof generateLessonsSchema>;

// A-08: Admin uchun Guruh tafsilotlari (Umumiy, O'quvchilar, Darslar, Vazifalar, Materiallar, Statistika)
export function GroupDetailPage() {
  const { id } = useParams();
  const groupId = Number(id);
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();

  // Umumiy tab: jadval holati
  const [schedule, setSchedule] = useState<ScheduleSlot[]>([]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // O'quvchilar tab: qo'shish, ko'chirish, chiqarish
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [transferTarget, setTransferTarget] = useState<Enrollment | null>(null);
  const [transferGroupId, setTransferGroupId] = useState('');
  const [leaveTarget, setLeaveTarget] = useState<Enrollment | null>(null);

  // Darslar tab: filtr va modallar
  const [lessonsFrom, setLessonsFrom] = useState('');
  const [lessonsTo, setLessonsTo] = useState('');
  const [addLessonOpen, setAddLessonOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [viewingLesson, setViewingLesson] = useState<Lesson | null>(null);

  // Vazifalar tab: topshirishlar modali
  const [viewingAssignment, setViewingAssignment] = useState<Assignment | null>(null);

  const groupQuery = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => getGroupByIdApi(groupId),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const teachersQuery = useQuery({
    queryKey: ['users', { role: 'TEACHER', status: 'ACTIVE', size: 100 }],
    queryFn: () => listUsersApi({ role: 'TEACHER', status: 'ACTIVE', size: 100 }),
  });

  const studentsQuery = useQuery({
    queryKey: ['group-students', groupId],
    queryFn: () => listGroupStudentsApi(groupId),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const studentSearchQuery = useQuery({
    queryKey: ['users', { role: 'STUDENT', status: 'ACTIVE', search: studentSearch, size: 20 }],
    queryFn: () =>
      listUsersApi({
        role: 'STUDENT',
        status: 'ACTIVE',
        search: studentSearch || undefined,
        size: 20,
      }),
  });

  const activeGroupsQuery = useQuery({
    queryKey: ['groups', { status: 'ACTIVE', size: 100 }],
    queryFn: () => listGroupsApi({ status: 'ACTIVE', size: 100 }),
    enabled: Boolean(transferTarget),
  });

  const lessonsQuery = useQuery({
    queryKey: ['group-lessons', groupId, { from: lessonsFrom, to: lessonsTo }],
    queryFn: () =>
      listGroupLessonsApi(groupId, {
        from: lessonsFrom || undefined,
        to: lessonsTo || undefined,
        size: 50,
      }),
    enabled: Number.isFinite(groupId) && groupId > 0,
  });

  const lessonAttendanceQuery = useQuery({
    queryKey: ['lesson-attendance', viewingLesson?.id],
    queryFn: () => getLessonAttendanceApi(viewingLesson!.id),
    enabled: Boolean(viewingLesson),
  });

  const assignmentsQuery = useQuery({
    queryKey: ['group-assignments', groupId],
    queryFn: () => listGroupAssignmentsApi(groupId, { size: 50 }),
    enabled: Number.isFinite(groupId) && groupId > 0 && hasFeature('ASSIGNMENTS'),
  });

  const submissionsQuery = useQuery({
    queryKey: ['assignment-submissions', viewingAssignment?.id],
    queryFn: () => listAssignmentSubmissionsApi(viewingAssignment!.id, { size: 50 }),
    enabled: Boolean(viewingAssignment),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<UpdateGroupValues>({
    resolver: zodResolver(updateGroupSchema),
    mode: 'onBlur',
  });

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    if (groupQuery.data) {
      reset({
        teacherId: groupQuery.data.teacher.id,
        name: groupQuery.data.name,
        startDate: groupQuery.data.startDate,
        endDate: groupQuery.data.endDate ?? '',
        maxStudents: groupQuery.data.maxStudents,
        lessonsPerModule: groupQuery.data.lessonsPerModule ?? 12,
        status: groupQuery.data.status,
      });
      setSchedule(groupQuery.data.schedule);
    }
  }, [groupQuery.data, reset]);

  const updateGroupMutation = useMutation({
    mutationFn: (values: UpdateGroupValues) =>
      updateGroupApi(groupId, {
        teacherId: values.teacherId,
        name: values.name.trim(),
        startDate: values.startDate,
        endDate: values.endDate || undefined,
        maxStudents: values.maxStudents,
        lessonsPerModule: values.lessonsPerModule,
        status: values.status as GroupStatus,
        schedule,
      }),
    onSuccess: () => {
      toast.success("Guruh ma'lumotlari saqlandi");
      void queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  const enrollMutation = useMutation({
    mutationFn: () => enrollStudentApi(Number(selectedStudentId), groupId),
    onSuccess: () => {
      toast.success("O'quvchi guruhga qo'shildi");
      void queryClient.invalidateQueries({ queryKey: ['group-students', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedStudentId('');
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const transferMutation = useMutation({
    mutationFn: () => transferEnrollmentApi(transferTarget!.id, Number(transferGroupId)),
    onSuccess: () => {
      toast.success("O'quvchi boshqa guruhga ko'chirildi");
      void queryClient.invalidateQueries({ queryKey: ['group-students', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setTransferTarget(null);
      setTransferGroupId('');
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const leaveMutation = useMutation({
    mutationFn: (enrollmentId: number) => leaveEnrollmentApi(enrollmentId),
    onSuccess: () => {
      toast.success("O'quvchi guruhdan chiqarildi");
      void queryClient.invalidateQueries({ queryKey: ['group-students', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setLeaveTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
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

  const generateForm = useForm<GenerateLessonsValues>({
    resolver: zodResolver(generateLessonsSchema),
    defaultValues: { from: '', to: '' },
  });

  const generateMutation = useMutation({
    mutationFn: (values: GenerateLessonsValues) => generateLessonsApi(groupId, values),
    onSuccess: (created) => {
      toast.success(`${created.length} ta dars yaratildi`);
      void queryClient.invalidateQueries({ queryKey: ['group-lessons', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['attendance-matrix', groupId] });
      void queryClient.invalidateQueries({ queryKey: ['group-statistics', groupId] });
      generateForm.reset();
      setGenerateOpen(false);
    },
    onError: (err) => handleFormApiError(err, generateForm.setError),
  });

  if (groupQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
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

  const isGroupFull = group.availableSeats <= 0;

  const tabItems: TabItem[] = [
    {
      key: 'jadval',
      label: 'Jadval (Matrix)',
      content: <MatrixAttendanceView groupId={group.id} role="ADMIN" />,
    },
    {
      key: 'umumiy',
      label: 'Umumiy',
      content: (
        <Card className="max-w-2xl">
          <form
            onSubmit={handleSubmit((values) => {
              const schedErr = validateScheduleSlots(schedule);
              if (schedErr) {
                setScheduleError(schedErr);
                return;
              }
              setScheduleError(null);
              updateGroupMutation.mutate(values);
            })}
            noValidate
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Guruh nomi"
                required
                error={errors.name?.message}
                {...register('name')}
              />
              <Select
                label="O'qituvchi"
                required
                error={errors.teacherId?.message}
                options={(teachersQuery.data?.content ?? []).map((t) => ({
                  value: String(t.id),
                  label: `${t.firstName} ${t.lastName}`,
                }))}
                {...register('teacherId')}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                type="date"
                label="Boshlanish sanasi"
                required
                error={errors.startDate?.message}
                {...register('startDate')}
              />
              <Input
                type="date"
                label="Tugash sanasi"
                error={errors.endDate?.message}
                {...register('endDate')}
              />
              <Input
                type="number"
                min={1}
                max={200}
                label="Sig'im"
                required
                error={errors.maxStudents?.message}
                {...register('maxStudents')}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Holat"
                required
                options={[
                  { value: 'ACTIVE', label: 'Faol' },
                  { value: 'FINISHED', label: 'Tugagan' },
                ]}
                {...register('status')}
              />
              <Input
                type="number"
                min={1}
                max={60}
                label="1 moduldagi darslar soni"
                required
                helperText="Masalan: 8, 12 yoki 20"
                error={errors.lessonsPerModule?.message}
                {...register('lessonsPerModule')}
              />
            </div>

            <ScheduleEditor
              value={schedule}
              onChange={(next) => {
                setSchedule(next);
                if (scheduleError) setScheduleError(null);
              }}
              error={scheduleError ?? undefined}
            />

            <div className="flex justify-end">
              <Button type="submit" loading={updateGroupMutation.isPending}>
                Saqlash
              </Button>
            </div>
          </form>
        </Card>
      ),
    },
    {
      key: 'oquvchilar',
      label: `O'quvchilar (${group.enrolledCount}/${group.maxStudents})`,
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Combobox
                  label="Guruhga o'quvchi qo'shish"
                  placeholder={
                    isGroupFull
                      ? "Guruh to'lgan (bo'sh o'rin yo'q)"
                      : "O'quvchi ismi yoki telefonini qidiring..."
                  }
                  disabled={isGroupFull}
                  value={selectedStudentId}
                  onChange={(val) => setSelectedStudentId(val)}
                  onSearchChange={setStudentSearch}
                  isLoading={studentSearchQuery.isFetching}
                  options={(studentSearchQuery.data?.content ?? []).map((st) => ({
                    value: String(st.id),
                    label: `${st.firstName} ${st.lastName}`,
                    description: formatPhone(st.phone),
                  }))}
                />
              </div>
              <Button
                disabled={!selectedStudentId || isGroupFull}
                loading={enrollMutation.isPending}
                onClick={() => enrollMutation.mutate()}
              >
                <Plus className="h-4 w-4" />
                O'quvchi qo'shish
              </Button>
            </div>
          </Card>

          {studentsQuery.isLoading ? (
            <Skeleton className="h-44 w-full" />
          ) : studentsQuery.isError ? (
            <ErrorState
              message={parseApiError(studentsQuery.error).message}
              onRetry={() => void studentsQuery.refetch()}
            />
          ) : (studentsQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Guruhda hali o'quvchilar yo'q"
              description="Yuqoridagi qidiruv orqali o'quvchini guruhga yozing."
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {studentsQuery.data!.map((enr) => (
                  <div
                    key={enr.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div>
                      <Link
                        to={`/admin/students/${enr.student.id}`}
                        className="text-sm font-medium text-primary-600 hover:underline"
                      >
                        {enr.student.fullName}
                      </Link>
                      <div className="mt-0.5 text-xs text-muted tabular-nums">
                        {formatPhone(enr.student.phone)} · Yozilgan:{' '}
                        {formatDate(enr.enrolledAt.slice(0, 10))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <EnrollmentStatusBadge status={enr.status} />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setTransferTarget(enr);
                          setTransferGroupId('');
                        }}
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Ko'chirish
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-danger hover:bg-danger-bg"
                        onClick={() => setLeaveTarget(enr)}
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Chiqarish
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ),
    },
    {
      key: 'darslar',
      label: 'Darslar',
      content: (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-2 gap-3 sm:max-w-md">
              <Input
                type="date"
                label="Dan"
                value={lessonsFrom}
                onChange={(e) => setLessonsFrom(e.target.value)}
              />
              <Input
                type="date"
                label="Gacha"
                value={lessonsTo}
                onChange={(e) => setLessonsTo(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setGenerateOpen(true)}>
                <Sparkles className="h-4 w-4" />
                Jadval bo'yicha yaratish
              </Button>
              <Button onClick={() => setAddLessonOpen(true)}>
                <CalendarPlus className="h-4 w-4" />
                Dars qo'shish
              </Button>
            </div>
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
              title="Hali darslar yaratilmagan"
              description="Darsni qo'lda qo'shing yoki jadval bo'yicha avtomatik yarating."
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {lessonsQuery.data!.content.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setViewingLesson(lesson)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
                  >
                    <div>
                      <div className="text-sm font-medium text-text">
                        {lesson.topic || 'Mavzu kiritilmagan'}
                      </div>
                      <div className="text-xs text-muted tabular-nums">
                        {formatDate(lesson.lessonDate)}
                      </div>
                    </div>
                    <Badge variant="info">Davomatni ko'rish</Badge>
                  </button>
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
      ) : assignmentsQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : assignmentsQuery.isError ? (
        <ErrorState
          message={parseApiError(assignmentsQuery.error).message}
          onRetry={() => void assignmentsQuery.refetch()}
        />
      ) : (assignmentsQuery.data?.content.length ?? 0) === 0 ? (
        <EmptyState title="Hali vazifalar yo'q" description="Vazifalarni guruh o'qituvchisi beradi." />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-border">
            {assignmentsQuery.data!.content.map((asg) => (
              <button
                key={asg.id}
                type="button"
                onClick={() => setViewingAssignment(asg)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-text">{asg.title}</div>
                  <div className="text-xs text-muted tabular-nums">
                    Muddat: {formatDateTime(asg.deadline)} · Maksimal: {formatScore(asg.maxScore)} ball
                  </div>
                </div>
                <Badge variant={asg.deadlinePassed ? 'danger' : 'info'}>
                  {asg.deadlinePassed ? "Muddat o'tgan" : 'Topshirishlarni ko‘rish'}
                </Badge>
              </button>
            ))}
          </div>
        </Card>
      ),
    },
    {
      key: 'materiallar',
      label: 'Materiallar',
      content: <GroupMaterialsTab groupId={groupId} canDelete />,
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
        description={`${group.course.name} · ${group.teacher.fullName} · O'rinlar: ${group.enrolledCount}/${group.maxStudents}`}
        backTo="/admin/groups"
        backLabel="Guruhlar ro'yxati"
        actions={<GroupStatusBadge status={group.status} />}
      />

      <Tabs items={tabItems} defaultTab="umumiy" />

      {/* Boshqa guruhga ko'chirish modali */}
      <Modal
        open={Boolean(transferTarget)}
        onOpenChange={(open) => {
          if (!open) setTransferTarget(null);
        }}
        title="O'quvchini boshqa guruhga ko'chirish"
        description={transferTarget ? transferTarget.student.fullName : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTransferTarget(null)}>
              Bekor qilish
            </Button>
            <Button
              disabled={!transferGroupId}
              loading={transferMutation.isPending}
              onClick={() => transferMutation.mutate()}
            >
              Ko'chirish
            </Button>
          </>
        }
      >
        <Select
          label="Yangi faol guruh"
          required
          value={transferGroupId}
          onChange={(e) => setTransferGroupId(e.target.value)}
          placeholder="Guruhni tanlang..."
          options={(activeGroupsQuery.data?.content ?? [])
            .filter((g) => g.id !== groupId)
            .map((g) => ({
              value: String(g.id),
              label: `${g.name} (${g.course.name}) — bo'sh o'rin: ${g.availableSeats}`,
            }))}
        />
      </Modal>

      {/* Guruhdan chiqarish tasdig'i */}
      <ConfirmDialog
        open={Boolean(leaveTarget)}
        onOpenChange={(open) => {
          if (!open) setLeaveTarget(null);
        }}
        title="O'quvchini guruhdan chiqarish"
        description={
          leaveTarget ? `${leaveTarget.student.fullName} ${group.name} guruhidan chiqariladi.` : ''
        }
        confirmLabel="Chiqarish"
        variant="danger"
        loading={leaveMutation.isPending}
        onConfirm={() => {
          if (leaveTarget) leaveMutation.mutate(leaveTarget.id);
        }}
      />

      {/* Bitta dars qo'shish modali */}
      <Modal
        open={addLessonOpen}
        onOpenChange={setAddLessonOpen}
        title="Dars qo'shish"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddLessonOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" form="add-lesson-form" loading={createLessonMutation.isPending}>
              Yaratish
            </Button>
          </>
        }
      >
        <form
          id="add-lesson-form"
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
            placeholder="Masalan: JPA va Hibernate asoslari"
            error={lessonForm.formState.errors.topic?.message}
            {...lessonForm.register('topic')}
          />
        </form>
      </Modal>

      {/* Jadval bo'yicha darslarni avtomatik generatsiya qilish modali */}
      <Modal
        open={generateOpen}
        onOpenChange={setGenerateOpen}
        title="Jadval bo'yicha darslarni yaratish"
        description="Guruh jadvalidagi hafta kunlari bo'yicha ko'pi bilan 366 kunlik darslar yaratiladi."
        footer={
          <>
            <Button variant="secondary" onClick={() => setGenerateOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" form="generate-lessons-form" loading={generateMutation.isPending}>
              Yaratish
            </Button>
          </>
        }
      >
        <form
          id="generate-lessons-form"
          onSubmit={generateForm.handleSubmit((v) => generateMutation.mutate(v))}
          noValidate
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Input
            type="date"
            label="Dan"
            required
            error={generateForm.formState.errors.from?.message}
            {...generateForm.register('from')}
          />
          <Input
            type="date"
            label="Gacha"
            required
            error={generateForm.formState.errors.to?.message}
            {...generateForm.register('to')}
          />
        </form>
      </Modal>

      {/* Dars davomati (faqat o'qish) modali */}
      <Modal
        open={Boolean(viewingLesson)}
        onOpenChange={(open) => {
          if (!open) setViewingLesson(null);
        }}
        title={
          viewingLesson ? `${formatDate(viewingLesson.lessonDate)} — dars davomati` : 'Davomat'
        }
        description={viewingLesson?.topic ?? undefined}
      >
        {lessonAttendanceQuery.isLoading ? (
          <Skeleton className="h-36 w-full" />
        ) : lessonAttendanceQuery.isError ? (
          <ErrorState
            message={parseApiError(lessonAttendanceQuery.error).message}
            onRetry={() => void lessonAttendanceQuery.refetch()}
          />
        ) : (lessonAttendanceQuery.data?.length ?? 0) === 0 ? (
          <EmptyState title="Bu darsda o'quvchilar topilmadi" />
        ) : (
          <div className="divide-y divide-border rounded-card border border-border">
            {lessonAttendanceQuery.data!.map((item) => (
              <div key={item.studentId} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="text-sm font-medium text-text">{item.fullName}</div>
                  {item.note && <div className="text-xs text-muted">{item.note}</div>}
                </div>
                <AttendanceStatusBadge status={item.status} />
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Vazifa topshirishlari (faqat o'qish) modali */}
      <Modal
        open={Boolean(viewingAssignment)}
        onOpenChange={(open) => {
          if (!open) setViewingAssignment(null);
        }}
        title={viewingAssignment ? `${viewingAssignment.title} — topshirishlar` : 'Topshirishlar'}
        size="lg"
      >
        {submissionsQuery.isLoading ? (
          <Skeleton className="h-36 w-full" />
        ) : submissionsQuery.isError ? (
          <ErrorState
            message={parseApiError(submissionsQuery.error).message}
            onRetry={() => void submissionsQuery.refetch()}
          />
        ) : (submissionsQuery.data?.content.length ?? 0) === 0 ? (
          <EmptyState title="Hali javob topshirilmagan" />
        ) : (
          <div className="divide-y divide-border rounded-card border border-border">
            {submissionsQuery.data!.content.map((sub) => (
              <div key={sub.id} className="space-y-1.5 px-4 py-3.5 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-text">{sub.student.fullName}</span>
                  <div className="flex items-center gap-1.5">
                    {sub.late && <Badge variant="warning">Kech</Badge>}
                    <Badge variant={sub.graded ? 'info' : 'muted'}>
                      {sub.graded ? `Baholangan (${formatScore(sub.score)} ball)` : 'Baholanmagan'}
                    </Badge>
                  </div>
                </div>
                {sub.textAnswer && <p className="text-xs text-muted">{sub.textAnswer}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
                  <span>Topshirilgan: {formatDateTime(sub.submittedAt)}</span>
                  {sub.hasFile && sub.fileName && (
                    <span className="inline-flex items-center gap-1 text-primary-600">
                      <Download className="h-3.5 w-3.5" />
                      {sub.fileName} ({formatFileSize(sub.fileSize)})
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
