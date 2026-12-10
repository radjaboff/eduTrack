import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Download } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { getAssignmentByIdApi, listAssignmentSubmissionsApi } from '@/api/assignments.api';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { gradeSubmissionApi } from '@/api/grades.api';
import type { Submission } from '@/api/types';
import { DataTable, type DataTableColumn, type SortState } from '@/components/shared/DataTable';
import { Modal } from '@/components/shared/Modal';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { downloadAuthorizedFile } from '@/lib/download';
import { formatDateTime, formatFileSize, formatScore } from '@/lib/format';

// Baho qo'yish formasi sxemasi (GradeRequest.java asosida)
const createGradeSchema = (maxScore: number) =>
  z.object({
    score: z.coerce
      .number({ invalid_type_error: "Ball son bo'lishi kerak" })
      .min(0, "Ball manfiy bo'lmasligi kerak")
      .max(maxScore, `Ball ${maxScore} dan oshmasligi kerak`),
    comment: z.string().trim().max(1000, 'Izoh 1000 belgidan oshmasligi kerak').optional(),
  });

type GradeFormValues = {
  score: number;
  comment?: string;
};

// T-05: O'qituvchi uchun vazifa tafsilotlari, topshirishlar ro'yxati va baholash sahifasi
export function TeacherAssignmentPage() {
  const { id } = useParams();
  const assignmentId = Number(id);
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlPage = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const rawSort = searchParams.get('sort') ?? 'submittedAt,desc';
  const [sortField, sortDir] = rawSort.split(',');
  const sortState: SortState = {
    field: ['id', 'submittedAt', 'late', 'graded'].includes(sortField) ? sortField : 'submittedAt',
    direction: sortDir === 'asc' ? 'asc' : 'desc',
  };

  const [gradingSub, setGradingSub] = useState<Submission | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const assignmentQuery = useQuery({
    queryKey: ['assignment', assignmentId],
    queryFn: () => getAssignmentByIdApi(assignmentId),
    enabled: Number.isFinite(assignmentId) && assignmentId > 0 && hasFeature('ASSIGNMENTS'),
  });

  const submissionsQuery = useQuery({
    queryKey: [
      'assignment-submissions',
      assignmentId,
      { page: urlPage, sort: `${sortState.field},${sortState.direction}` },
    ],
    queryFn: () =>
      listAssignmentSubmissionsApi(assignmentId, {
        page: urlPage,
        size: 20,
        sort: `${sortState.field},${sortState.direction}`,
      }),
    placeholderData: keepPreviousData,
    enabled: Number.isFinite(assignmentId) && assignmentId > 0 && hasFeature('ASSIGNMENTS'),
  });

  const maxScore = assignmentQuery.data?.maxScore ?? 100;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<GradeFormValues>({
    resolver: zodResolver(createGradeSchema(maxScore)),
    mode: 'onBlur',
    defaultValues: { score: 0, comment: '' },
  });

  // Modal ochilganda R1 maydonlari (mavjud ball va izoh) bilan oldindan to'ldiriladi
  useEffect(() => {
    if (gradingSub) {
      reset({
        score: gradingSub.score ?? 0,
        comment: gradingSub.gradeComment ?? '',
      });
    }
  }, [gradingSub, reset]);

  const gradeMutation = useMutation({
    mutationFn: (values: GradeFormValues) =>
      gradeSubmissionApi(gradingSub!.id, {
        score: values.score,
        comment: values.comment?.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Baho saqlandi');
      void queryClient.invalidateQueries({ queryKey: ['assignment-submissions', assignmentId] });
      void queryClient.invalidateQueries({ queryKey: ['student-grades'] });
      setGradingSub(null);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  // Topshirilgan faylni Authorization bilan yuklab oladi
  const handleDownload = async (sub: Submission) => {
    setDownloadingId(sub.id);
    try {
      await downloadAuthorizedFile(
        `/submissions/${sub.id}/file`,
        sub.fileName ?? `topshirish-${sub.id}`,
      );
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setDownloadingId(null);
    }
  };

  if (!hasFeature('ASSIGNMENTS')) {
    return <FeatureDisabledState />;
  }

  if (assignmentQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (assignmentQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(assignmentQuery.error).message}
        onRetry={() => void assignmentQuery.refetch()}
      />
    );
  }

  const assignment = assignmentQuery.data;
  if (!assignment) return null;

  const columns: DataTableColumn<Submission>[] = [
    {
      key: 'student',
      header: "O'quvchi",
      render: (row) => <span className="font-medium text-text">{row.student.fullName}</span>,
    },
    {
      key: 'submittedAt',
      header: 'Topshirilgan vaqt',
      sortField: 'submittedAt',
      render: (row) => (
        <span className="tabular-nums text-muted">{formatDateTime(row.submittedAt)}</span>
      ),
    },
    {
      key: 'late',
      header: 'Muddat',
      sortField: 'late',
      render: (row) =>
        row.late ? <Badge variant="warning">Kech</Badge> : <Badge variant="success">Vaqtida</Badge>,
    },
    {
      key: 'graded',
      header: 'Holat',
      sortField: 'graded',
      render: (row) =>
        row.graded ? (
          <Badge variant="info">
            Baholangan
            {row.score !== null && row.score !== undefined ? ` (${formatScore(row.score)})` : ''}
          </Badge>
        ) : (
          <Badge variant="muted">Baholanmagan</Badge>
        ),
    },
    {
      key: 'file',
      header: 'Fayl',
      render: (row) =>
        row.hasFile ? (
          <Button
            size="sm"
            variant="secondary"
            loading={downloadingId === row.id}
            onClick={() => void handleDownload(row)}
          >
            <Download className="h-3.5 w-3.5" />
            Yuklab olish
          </Button>
        ) : (
          <span className="text-xs text-muted">—</span>
        ),
    },
  ];

  const pageData = submissionsQuery.data;

  return (
    <div className="space-y-5">
      <PageHeader
        title={assignment.title}
        backTo={`/teacher/groups/${assignment.groupId}?tab=vazifalar`}
        backLabel="Guruh vazifalari"
      />

      <Card className="space-y-2">
        {assignment.description && <p className="text-sm text-text">{assignment.description}</p>}
        <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted tabular-nums">
          <span>Muddat: {formatDateTime(assignment.deadline)}</span>
          <span>Maksimal ball: {formatScore(assignment.maxScore)}</span>
          <span>Vazn: {formatScore(assignment.weight)}</span>
        </div>
      </Card>

      <DataTable
        data={pageData?.content ?? []}
        columns={columns}
        getRowKey={(row) => row.id}
        renderActions={(row) => (
          <Button size="sm" onClick={() => setGradingSub(row)}>
            <Award className="h-3.5 w-3.5" />
            {row.graded ? 'Tahrirlash' : 'Baholash'}
          </Button>
        )}
        renderMobileCard={(row) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="font-semibold text-text">{row.student.fullName}</div>
              <div className="flex items-center gap-1.5">
                {row.late && <Badge variant="warning">Kech</Badge>}
                <Badge variant={row.graded ? 'info' : 'muted'}>
                  {row.graded ? 'Baholangan' : 'Baholanmagan'}
                </Badge>
              </div>
            </div>
            <div className="text-xs text-muted tabular-nums">
              {formatDateTime(row.submittedAt)}
            </div>
            {row.hasFile && (
              <Button
                size="sm"
                variant="secondary"
                loading={downloadingId === row.id}
                onClick={() => void handleDownload(row)}
              >
                <Download className="h-3.5 w-3.5" />
                {row.fileName || 'Yuklab olish'} ({formatFileSize(row.fileSize)})
              </Button>
            )}
          </div>
        )}
        isLoading={submissionsQuery.isLoading}
        isFetching={submissionsQuery.isFetching}
        isError={submissionsQuery.isError}
        errorMessage={submissionsQuery.error ? parseApiError(submissionsQuery.error).message : undefined}
        onRetry={() => void submissionsQuery.refetch()}
        emptyTitle="Hali topshirishlar yo'q"
        emptyDescription="O'quvchilar javob yuborgach shu yerda ko'rinadi."
        sort={sortState}
        onSortChange={(next) =>
          setSearchParams((prev) => {
            const p = new URLSearchParams(prev);
            p.set('sort', `${next.field},${next.direction}`);
            p.set('page', '0');
            return p;
          })
        }
        page={pageData?.page ?? urlPage}
        size={pageData?.size ?? 20}
        totalElements={pageData?.totalElements ?? 0}
        totalPages={pageData?.totalPages ?? 0}
        onPageChange={(nextPage) =>
          setSearchParams((prev) => {
            const p = new URLSearchParams(prev);
            p.set('page', String(nextPage));
            return p;
          })
        }
      />

      {/* Baholash modali */}
      <Modal
        open={Boolean(gradingSub)}
        onOpenChange={(open) => {
          if (!open) setGradingSub(null);
        }}
        title={gradingSub ? `${gradingSub.student.fullName} — baholash` : 'Baholash'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setGradingSub(null)}>
              Bekor qilish
            </Button>
            <Button type="submit" form="grade-submission-form" loading={gradeMutation.isPending}>
              Saqlash
            </Button>
          </>
        }
      >
        {gradingSub && (
          <form
            id="grade-submission-form"
            onSubmit={handleSubmit((v) => gradeMutation.mutate(v))}
            noValidate
            className="space-y-4"
          >
            <div className="rounded-control border border-border bg-bg p-3 text-sm">
              <div className="mb-1 text-xs font-medium text-muted">O'quvchi javobi</div>
              <p className="whitespace-pre-wrap text-text">
                {gradingSub.textAnswer || 'Matnli javob yuborilmagan'}
              </p>
              {gradingSub.hasFile && gradingSub.fileName && (
                <div className="mt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={downloadingId === gradingSub.id}
                    onClick={() => void handleDownload(gradingSub)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {gradingSub.fileName}
                  </Button>
                </div>
              )}
            </div>

            <Input
              type="number"
              min={0}
              max={assignment.maxScore}
              step="0.5"
              label={`Ball (0 dan ${formatScore(assignment.maxScore)} gacha)`}
              required
              error={errors.score?.message}
              {...register('score')}
            />

            <div className="space-y-1.5">
              <label htmlFor="grade-comment" className="block text-sm font-medium text-text">
                Izoh
              </label>
              <textarea
                id="grade-comment"
                rows={3}
                placeholder="O'quvchiga fikr-mulohaza..."
                className="w-full rounded-control border border-border bg-sidebar p-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
                {...register('comment')}
              />
              {errors.comment?.message && (
                <p className="text-xs text-danger" role="alert">
                  {errors.comment.message}
                </p>
              )}
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
