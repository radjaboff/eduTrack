import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, Plus, Trash2, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { getStudentAttendanceApi } from '@/api/attendance.api';
import {
  enrollStudentApi,
  leaveEnrollmentApi,
  listStudentGroupsApi,
  transferEnrollmentApi,
} from '@/api/enrollments.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { getStudentGradesApi } from '@/api/grades.api';
import { listGroupsApi } from '@/api/groups.api';
import type { StudentGroupItem } from '@/api/types.planned';
import {
  getUserByIdApi,
  linkStudentParentApi,
  listStudentParentsApi,
  listUsersApi,
  unlinkStudentParentApi,
  updateUserApi,
} from '@/api/users.api';
import { Combobox } from '@/components/shared/Combobox';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import {
  AttendanceStatusBadge,
  GroupStatusBadge,
  UserStatusBadge,
} from '@/components/shared/StatusBadge';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { StudentPaymentsView } from '@/features/payments/StudentPaymentsView';
import { DAY_OF_WEEK_LABELS, GRADE_KIND_LABELS } from '@/lib/enums';
import {
  formatDate,
  formatDateTime,
  formatPercent,
  formatPhone,
  formatScore,
  formatTime,
} from '@/lib/format';

// Ma'lumotlarni tahrirlash formasi sxemasi
const editProfileSchema = z.object({
  firstName: z.string().trim().min(1, 'Ism kiritilishi shart').max(80),
  lastName: z.string().trim().min(1, 'Familiya kiritilishi shart').max(80),
  phone: z.string().trim().regex(/^\+998\d{9}$/, 'Telefon formati: +998 va 9 raqam'),
});
type EditProfileValues = z.infer<typeof editProfileSchema>;

// A-03: O'quvchi tafsilotlari sahifasi (Ma'lumot, Guruhlar, Davomat, Baholar, To'lovlar, Ota-onalar)
export function StudentDetailPage() {
  const { id } = useParams();
  const studentId = Number(id);
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();

  // Guruhga yozish / ko'chirish / chiqarish holatlari
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedEnrollGroupId, setSelectedEnrollGroupId] = useState('');
  const [transferTarget, setTransferTarget] = useState<StudentGroupItem | null>(null);
  const [transferGroupId, setTransferGroupId] = useState('');
  const [leaveTarget, setLeaveTarget] = useState<StudentGroupItem | null>(null);

  // Davomat filtrlari
  const [attGroupId, setAttGroupId] = useState('');
  const [attFrom, setAttFrom] = useState('');
  const [attTo, setAttTo] = useState('');

  // Ota-ona bog'lash holatlari
  const [parentSearch, setParentSearch] = useState('');
  const [selectedParentId, setSelectedParentId] = useState('');
  const [unlinkParentId, setUnlinkParentId] = useState<number | null>(null);

  const studentQuery = useQuery({
    queryKey: ['user', studentId],
    queryFn: () => getUserByIdApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const groupsQuery = useQuery({
    queryKey: ['student-groups', studentId],
    queryFn: () => listStudentGroupsApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const activeGroupsQuery = useQuery({
    queryKey: ['groups', { status: 'ACTIVE', size: 100 }],
    queryFn: () => listGroupsApi({ status: 'ACTIVE', size: 100 }),
    enabled: enrollOpen || Boolean(transferTarget),
  });

  const attendanceQuery = useQuery({
    queryKey: ['student-attendance', studentId, { groupId: attGroupId, from: attFrom, to: attTo }],
    queryFn: () =>
      getStudentAttendanceApi(studentId, {
        groupId: attGroupId ? Number(attGroupId) : undefined,
        from: attFrom || undefined,
        to: attTo || undefined,
      }),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const gradesQuery = useQuery({
    queryKey: ['student-grades', studentId],
    queryFn: () => getStudentGradesApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0 && hasFeature('GRADES'),
  });

  const parentsQuery = useQuery({
    queryKey: ['student-parents', studentId],
    queryFn: () => listStudentParentsApi(studentId),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const parentSearchQuery = useQuery({
    queryKey: ['users', { role: 'PARENT', search: parentSearch, size: 20 }],
    queryFn: () =>
      listUsersApi({ role: 'PARENT', search: parentSearch || undefined, status: 'ACTIVE', size: 20 }),
    enabled: Number.isFinite(studentId) && studentId > 0,
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<EditProfileValues>({
    resolver: zodResolver(editProfileSchema),
    mode: 'onBlur',
  });

  useEffect(() => {
    if (studentQuery.data) {
      reset({
        firstName: studentQuery.data.firstName,
        lastName: studentQuery.data.lastName,
        phone: studentQuery.data.phone,
      });
    }
  }, [studentQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: EditProfileValues) => updateUserApi(studentId, values),
    onSuccess: () => {
      toast.success("O'quvchi ma'lumotlari saqlandi");
      void queryClient.invalidateQueries({ queryKey: ['user', studentId] });
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  const enrollMutation = useMutation({
    mutationFn: () => enrollStudentApi(studentId, Number(selectedEnrollGroupId)),
    onSuccess: () => {
      toast.success("O'quvchi guruhga yozildi");
      void queryClient.invalidateQueries({ queryKey: ['student-groups', studentId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      setEnrollOpen(false);
      setSelectedEnrollGroupId('');
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const transferMutation = useMutation({
    mutationFn: () =>
      transferEnrollmentApi(transferTarget!.enrollmentId, Number(transferGroupId)),
    onSuccess: () => {
      toast.success("O'quvchi boshqa guruhga ko'chirildi");
      void queryClient.invalidateQueries({ queryKey: ['student-groups', studentId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      setTransferTarget(null);
      setTransferGroupId('');
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const leaveMutation = useMutation({
    mutationFn: (enrollmentId: number) => leaveEnrollmentApi(enrollmentId),
    onSuccess: () => {
      toast.success("O'quvchi guruhdan chiqarildi");
      void queryClient.invalidateQueries({ queryKey: ['student-groups', studentId] });
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      setLeaveTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const linkParentMutation = useMutation({
    mutationFn: (parentId: number) => linkStudentParentApi(studentId, parentId),
    onSuccess: () => {
      toast.success("Ota-ona bog'landi");
      void queryClient.invalidateQueries({ queryKey: ['student-parents', studentId] });
      setSelectedParentId('');
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const unlinkParentMutation = useMutation({
    mutationFn: (parentId: number) => unlinkStudentParentApi(studentId, parentId),
    onSuccess: () => {
      toast.success("Bog'lanish olib tashlandi");
      void queryClient.invalidateQueries({ queryKey: ['student-parents', studentId] });
      setUnlinkParentId(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  if (studentQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (studentQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(studentQuery.error).message}
        onRetry={() => void studentQuery.refetch()}
      />
    );
  }

  const student = studentQuery.data;
  if (!student) return null;

  const studentGroups = groupsQuery.data ?? [];
  const activeGroupOptions = (activeGroupsQuery.data?.content ?? []).map((g) => ({
    value: String(g.id),
    label: `${g.name} (${g.course.name}) — bo'sh o'rin: ${g.availableSeats}`,
  }));

  const tabItems: TabItem[] = [
    {
      key: 'malumot',
      label: "Ma'lumot",
      content: (
        <Card className="max-w-xl">
          <form
            onSubmit={handleSubmit((v) => updateMutation.mutate(v))}
            noValidate
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Ism" required error={errors.firstName?.message} {...register('firstName')} />
              <Input
                label="Familiya"
                required
                error={errors.lastName?.message}
                {...register('lastName')}
              />
            </div>
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  label="Telefon raqam"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.phone?.message}
                />
              )}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={updateMutation.isPending}>
                Saqlash
              </Button>
            </div>
          </form>
        </Card>
      ),
    },
    {
      key: 'guruhlar',
      label: 'Guruhlar',
      content: (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setEnrollOpen(true)}>
              <Plus className="h-4 w-4" />
              Guruhga yozish
            </Button>
          </div>
          {groupsQuery.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : groupsQuery.isError ? (
            <ErrorState
              message={parseApiError(groupsQuery.error).message}
              onRetry={() => void groupsQuery.refetch()}
            />
          ) : studentGroups.length === 0 ? (
            <EmptyState
              title="Hali guruhlarga yozilmagan"
              description="O'quvchini faol guruhlardan biriga yozing."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {studentGroups.map((item) => (
                <Card key={item.enrollmentId} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to={`/admin/groups/${item.group.id}`}
                        className="text-base font-semibold text-primary-600 hover:underline"
                      >
                        {item.group.name}
                      </Link>
                      <p className="text-xs text-muted">
                        {item.group.courseName} · {item.group.teacher.fullName}
                      </p>
                    </div>
                    <GroupStatusBadge status={item.group.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.group.schedule.map((slot) => (
                      <Badge key={slot.dayOfWeek} variant="primary">
                        {DAY_OF_WEEK_LABELS[slot.dayOfWeek].short} {formatTime(slot.startTime)}-
                        {formatTime(slot.endTime)}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setTransferTarget(item);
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
                      onClick={() => setLeaveTarget(item)}
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                      Chiqarish
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'davomat',
      label: 'Davomat',
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                label="Guruh"
                value={attGroupId}
                onChange={(e) => setAttGroupId(e.target.value)}
                placeholder="Barcha guruhlar"
                options={studentGroups.map((sg) => ({
                  value: String(sg.group.id),
                  label: sg.group.name,
                }))}
              />
              <Input
                type="date"
                label="Dan"
                value={attFrom}
                onChange={(e) => setAttFrom(e.target.value)}
              />
              <Input
                type="date"
                label="Gacha"
                value={attTo}
                onChange={(e) => setAttTo(e.target.value)}
              />
            </div>
          </Card>

          {attendanceQuery.isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : attendanceQuery.isError ? (
            <ErrorState
              message={parseApiError(attendanceQuery.error).message}
              onRetry={() => void attendanceQuery.refetch()}
            />
          ) : attendanceQuery.data ? (
            <>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-muted">Umumiy davomat foizi</span>
                  <span className="text-2xl font-semibold text-text tabular-nums">
                    {formatPercent(attendanceQuery.data.percent)}
                  </span>
                </div>
                <ProgressBar value={attendanceQuery.data.percent} />
                <div className="flex flex-wrap gap-3 text-xs text-muted tabular-nums">
                  <span>Bor: {attendanceQuery.data.presentCount}</span>
                  <span>Kech: {attendanceQuery.data.lateCount}</span>
                  <span>Yo'q: {attendanceQuery.data.absentCount}</span>
                  <span>Jami belgilangan: {attendanceQuery.data.markedLessons}</span>
                </div>
              </Card>

              {attendanceQuery.data.records.length === 0 ? (
                <EmptyState title="Davomat yozuvlari yo'q" />
              ) : (
                <Card className="p-0 overflow-hidden">
                  <div className="divide-y divide-border">
                    {attendanceQuery.data.records.map((rec) => (
                      <div
                        key={rec.lessonId}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div>
                          <div className="font-medium text-text tabular-nums">
                            {formatDate(rec.lessonDate)} · {rec.groupName}
                          </div>
                          {rec.note && <div className="text-xs text-muted">{rec.note}</div>}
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
      ),
    },
    {
      key: 'baholar',
      label: 'Baholar',
      content: !hasFeature('GRADES') ? (
        <FeatureDisabledState />
      ) : gradesQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : gradesQuery.isError ? (
        <ErrorState
          message={parseApiError(gradesQuery.error).message}
          onRetry={() => void gradesQuery.refetch()}
        />
      ) : gradesQuery.data ? (
        <div className="space-y-4">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted">O'rtacha baho</span>
              <span className="text-2xl font-semibold text-text tabular-nums">
                {formatPercent(gradesQuery.data.averagePercent)}
              </span>
            </div>
            <ProgressBar value={gradesQuery.data.averagePercent} />
          </Card>

          {gradesQuery.data.grades.length === 0 ? (
            <EmptyState title="Hali baholar yo'q" />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {gradesQuery.data.grades.map((g) => (
                  <div
                    key={g.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-text">{g.title}</span>
                        <Badge variant="info">{GRADE_KIND_LABELS[g.kind]}</Badge>
                      </div>
                      <div className="mt-0.5 text-xs text-muted">
                        {g.groupName} · {formatDateTime(g.gradedAt)}
                      </div>
                      {g.comment && <div className="mt-1 text-xs text-muted">{g.comment}</div>}
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-semibold text-text">
                        {formatScore(g.score)} / {formatScore(g.maxScore)}
                      </div>
                      <div className="text-xs text-muted">{formatPercent(g.percent)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ) : null,
    },
    {
      key: 'tolovlar',
      label: "To'lovlar",
      content: <StudentPaymentsView studentId={studentId} canReceivePayment />,
    },
    {
      key: 'ota-onalar',
      label: 'Ota-onalar',
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Combobox
                  label="Ota-onani bog'lash"
                  placeholder="Ota-ona ismi yoki telefonini qidiring..."
                  value={selectedParentId}
                  onChange={(val) => setSelectedParentId(val)}
                  onSearchChange={setParentSearch}
                  isLoading={parentSearchQuery.isFetching}
                  options={(parentSearchQuery.data?.content ?? []).map((p) => ({
                    value: String(p.id),
                    label: `${p.firstName} ${p.lastName}`,
                    description: formatPhone(p.phone),
                  }))}
                />
              </div>
              <Button
                disabled={!selectedParentId}
                loading={linkParentMutation.isPending}
                onClick={() => {
                  if (selectedParentId) linkParentMutation.mutate(Number(selectedParentId));
                }}
              >
                <Plus className="h-4 w-4" />
                Bog'lash
              </Button>
            </div>
          </Card>

          {parentsQuery.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : parentsQuery.isError ? (
            <ErrorState
              message={parseApiError(parentsQuery.error).message}
              onRetry={() => void parentsQuery.refetch()}
            />
          ) : (parentsQuery.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="Ota-ona bog'lanmagan"
              description="Yuqoridagi qidiruv orqali ota-onani tanlab bog'lang."
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <div className="divide-y divide-border">
                {parentsQuery.data!.map((parent) => (
                  <div
                    key={parent.id}
                    className="flex items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar
                        id={parent.id}
                        firstName={parent.firstName}
                        lastName={parent.lastName}
                        size="sm"
                      />
                      <div>
                        <div className="text-sm font-medium text-text">
                          {parent.firstName} {parent.lastName}
                        </div>
                        <div className="text-xs text-muted tabular-nums">
                          {formatPhone(parent.phone)}
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-bg"
                      onClick={() => setUnlinkParentId(parent.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                      Olib tashlash
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={formatPhone(student.phone)}
        backTo="/admin/students"
        backLabel="O'quvchilar ro'yxati"
        actions={<UserStatusBadge status={student.status} />}
      />

      <Tabs items={tabItems} defaultTab="malumot" />

      {/* Guruhga yozish modali */}
      <Modal
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        title="O'quvchini guruhga yozish"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEnrollOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              disabled={!selectedEnrollGroupId}
              loading={enrollMutation.isPending}
              onClick={() => enrollMutation.mutate()}
            >
              Yozish
            </Button>
          </>
        }
      >
        <Select
          label="Faol guruhni tanlang"
          required
          value={selectedEnrollGroupId}
          onChange={(e) => setSelectedEnrollGroupId(e.target.value)}
          placeholder="Guruhni tanlang..."
          options={activeGroupOptions}
        />
      </Modal>

      {/* Boshqa guruhga ko'chirish modali */}
      <Modal
        open={Boolean(transferTarget)}
        onOpenChange={(open) => {
          if (!open) setTransferTarget(null);
        }}
        title="Boshqa guruhga ko'chirish"
        description={transferTarget ? `Joriy guruh: ${transferTarget.group.name}` : undefined}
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
          label="Yangi guruh"
          required
          value={transferGroupId}
          onChange={(e) => setTransferGroupId(e.target.value)}
          placeholder="Yangi guruhni tanlang..."
          options={activeGroupOptions.filter(
            (opt) => Number(opt.value) !== transferTarget?.group.id,
          )}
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
          leaveTarget
            ? `${student.firstName} ${student.lastName} ${leaveTarget.group.name} guruhidan chiqariladi.`
            : ''
        }
        confirmLabel="Chiqarish"
        variant="danger"
        loading={leaveMutation.isPending}
        onConfirm={() => {
          if (leaveTarget) leaveMutation.mutate(leaveTarget.enrollmentId);
        }}
      />

      {/* Ota-ona bog'lanishini uzish tasdig'i */}
      <ConfirmDialog
        open={Boolean(unlinkParentId)}
        onOpenChange={(open) => {
          if (!open) setUnlinkParentId(null);
        }}
        title="Ota-ona bog'lanishini olib tashlash"
        description="Ota-ona bu o'quvchining ma'lumotlarini boshqa ko'ra olmaydi."
        confirmLabel="Olib tashlash"
        variant="danger"
        loading={unlinkParentMutation.isPending}
        onConfirm={() => {
          if (unlinkParentId) unlinkParentMutation.mutate(unlinkParentId);
        }}
      />
    </div>
  );
}
