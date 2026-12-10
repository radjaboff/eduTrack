import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Award, CheckCircle2, Download, Lock, Send } from 'lucide-react';
import { toast } from 'sonner';
import {
  getAssignmentByIdApi,
  getMySubmissionApi,
  submitAssignmentApi,
} from '@/api/assignments.api';
import { parseApiError } from '@/api/errors';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { PageHeader } from '@/components/shared/PageHeader';
import { ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { downloadAuthorizedFile } from '@/lib/download';
import { formatDateTime, formatFileSize, formatScore } from '@/lib/format';

// St-05: O'quvchining vazifa tafsiloti va javob topshirish (yoki qayta topshirish) sahifasi
export function StudentAssignmentPage() {
  const { id } = useParams();
  const assignmentId = Number(id);
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();

  const [textAnswer, setTextAnswer] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const assignmentQuery = useQuery({
    queryKey: ['assignment', assignmentId],
    queryFn: () => getAssignmentByIdApi(assignmentId),
    enabled: Number.isFinite(assignmentId) && assignmentId > 0 && hasFeature('ASSIGNMENTS'),
  });

  const mySubmissionQuery = useQuery({
    queryKey: ['my-submission', assignmentId],
    queryFn: () => getMySubmissionApi(assignmentId),
    enabled: Number.isFinite(assignmentId) && assignmentId > 0 && hasFeature('ASSIGNMENTS'),
  });

  useEffect(() => {
    if (mySubmissionQuery.data?.textAnswer) {
      setTextAnswer(mySubmissionQuery.data.textAnswer);
    }
  }, [mySubmissionQuery.data]);

  const submitMutation = useMutation({
    mutationFn: () =>
      submitAssignmentApi(assignmentId, {
        text: textAnswer,
        file,
        onProgress: setUploadProgress,
      }),
    onSuccess: (saved) => {
      toast.success(
        saved.late ? 'Javob kechikish belgisi bilan qabul qilindi' : 'Javob qabul qilindi',
      );
      setUploadProgress(null);
      setFile(null);
      queryClient.setQueryData(['my-submission', assignmentId], saved);
      void queryClient.invalidateQueries({ queryKey: ['student-assignments'] });
    },
    onError: (err) => {
      setUploadProgress(null);
      const parsed = parseApiError(err);
      setFormError(parsed.message);
      toast.error(parsed.message);
    },
  });

  // O'quvchi yuborgan faylni Authorization bilan yuklab oladi
  const handleDownloadOwnFile = async (submissionId: number, fileName: string | null) => {
    setDownloading(true);
    try {
      await downloadAuthorizedFile(`/submissions/${submissionId}/file`, fileName ?? 'javob');
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setDownloading(false);
    }
  };

  if (!hasFeature('ASSIGNMENTS')) {
    return <FeatureDisabledState />;
  }

  if (assignmentQuery.isLoading || mySubmissionQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-40 w-full" />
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

  if (mySubmissionQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(mySubmissionQuery.error).message}
        onRetry={() => void mySubmissionQuery.refetch()}
      />
    );
  }

  const assignment = assignmentQuery.data;
  if (!assignment) return null;

  const submission = mySubmissionQuery.data ?? null;
  const deadlinePassed = assignment.deadlinePassed;
  const isGraded = Boolean(submission?.graded);

  // St-05 holatlari:
  // (a) topshirilmagan, muddat o'tmagan -> [Topshirish]
  // (b) topshirilmagan, muddat o'tgan -> sariq "Kechikib topshirish" + [Topshirish]
  // (c) topshirilgan, muddat o'tmagan, baholanmagan -> [Qayta topshirish]
  // (d) topshirilgan va (muddat o'tgan yoki baholangan) -> faqat o'qish
  // (e) baholangan -> ball va izoh ko'rsatiladi
  const canSubmit = !submission || (!deadlinePassed && !isGraded);
  const submitButtonLabel = submission ? 'Qayta topshirish' : 'Topshirish';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedText = textAnswer.trim();
    if (trimmedText.length > 4000) {
      setFormError('Matn 4000 belgidan oshmasligi kerak');
      return;
    }
    if (!trimmedText && !file) {
      setFormError('Matnli javob yozing yoki fayl biriktiring');
      return;
    }
    submitMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={assignment.title}
        backTo="/student/assignments"
        backLabel="Vazifalar ro'yxati"
        actions={
          <Badge variant={deadlinePassed ? 'danger' : 'info'}>
            {deadlinePassed ? "Muddat o'tgan" : 'Faol'}
          </Badge>
        }
      />

      {/* Vazifa tavsifi kartasi */}
      <Card className="space-y-3">
        {assignment.description ? (
          <p className="whitespace-pre-wrap text-sm text-text">{assignment.description}</p>
        ) : (
          <p className="text-sm text-muted">Qo'shimcha tavsif berilmagan.</p>
        )}
        <div className="flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted tabular-nums">
          <span>Muddat: {formatDateTime(assignment.deadline)}</span>
          <span>Maksimal ball: {formatScore(assignment.maxScore)}</span>
          <span>Vazn: {formatScore(assignment.weight)}</span>
        </div>
      </Card>

      {/* (e) Baholangan natija kartasi */}
      {isGraded && submission && (
        <Card className="border-sky-500/30 bg-info-bg/50 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-info">
              <Award className="h-4 w-4" />
              Baholangan natija
            </div>
            {submission.score !== null && submission.score !== undefined && (
              <span className="text-lg font-semibold text-text tabular-nums">
                {formatScore(submission.score)} /{' '}
                {formatScore(submission.maxScore ?? assignment.maxScore)}
              </span>
            )}
          </div>
          {submission.gradeComment && (
            <p className="text-sm text-text">{submission.gradeComment}</p>
          )}
        </Card>
      )}

      {/* Joriy topshirish ma'lumoti */}
      {submission && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-text">
              <CheckCircle2 className="h-4 w-4 text-success" />
              Sizning topshirishingiz
            </div>
            <div className="flex items-center gap-2">
              {submission.late && <Badge variant="warning">Kech topshirilgan</Badge>}
              <span className="text-xs text-muted tabular-nums">
                {formatDateTime(submission.submittedAt)}
              </span>
            </div>
          </div>

          {submission.textAnswer && (
            <div className="rounded-control border border-border bg-bg p-3 text-sm text-text whitespace-pre-wrap">
              {submission.textAnswer}
            </div>
          )}

          {submission.hasFile && submission.fileName && (
            <Button
              size="sm"
              variant="secondary"
              loading={downloading}
              onClick={() => void handleDownloadOwnFile(submission.id, submission.fileName)}
            >
              <Download className="h-4 w-4" />
              {submission.fileName} ({formatFileSize(submission.fileSize)})
            </Button>
          )}
        </Card>
      )}

      {/* Topshirish yoki qayta topshirish formasi */}
      {canSubmit ? (
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-text">
            {submission ? 'Javobni yangilash' : 'Javob topshirish'}
          </h2>

          {!submission && deadlinePassed && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-control border border-amber-500/30 bg-warning-bg p-3 text-sm text-warning"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Kechikib topshirish: muddat o'tganligi sababli javob kechikkan deb belgilanadi.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <label htmlFor="submission-text" className="font-medium text-text">
                  Matnli javob
                </label>
                <span className="text-xs text-muted tabular-nums">{textAnswer.length} / 4000</span>
              </div>
              <textarea
                id="submission-text"
                rows={4}
                maxLength={4000}
                value={textAnswer}
                onChange={(e) => setTextAnswer(e.target.value)}
                placeholder="Javobingizni yoki havolani kiriting..."
                className="w-full rounded-control border border-border bg-sidebar p-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-text">Fayl biriktirish</span>
              <FileDropzone
                file={file}
                onChange={setFile}
                maxSizeMb={10}
                uploadProgress={uploadProgress}
              />
            </div>

            {formError && (
              <p className="text-xs text-danger" role="alert">
                {formError}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" loading={submitMutation.isPending}>
                <Send className="h-4 w-4" />
                {submitButtonLabel}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="flex items-center gap-3 text-sm text-muted">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            {isGraded
              ? "Baholangan topshirishni o'zgartirib bo'lmaydi."
              : "Muddat o'tganligi sababli qayta topshirish yopilgan."}
          </span>
        </Card>
      )}
    </div>
  );
}
