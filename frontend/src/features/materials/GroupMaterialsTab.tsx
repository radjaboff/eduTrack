import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { handleFormApiError, parseApiError } from '@/api/errors';
import {
  deleteMaterialApi,
  listGroupMaterialsApi,
  uploadGroupMaterialApi,
} from '@/api/materials.api';
import type { Material } from '@/api/types.planned';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FileDropzone } from '@/components/shared/FileDropzone';
import { Modal } from '@/components/shared/Modal';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { downloadAuthorizedFile } from '@/lib/download';
import { formatDateTime, formatFileSize } from '@/lib/format';

// Material yuklash formasi validatsiyasi (TZ 12.4)
const uploadMaterialSchema = z.object({
  title: z.string().trim().min(1, 'Sarlavha kiritilishi shart').max(200),
  description: z.string().trim().max(1000).optional(),
});
type UploadMaterialValues = z.infer<typeof uploadMaterialSchema>;

interface GroupMaterialsTabProps {
  groupId: number;
  canUpload?: boolean;
  canDelete?: boolean;
}

// T-07, A-08 va St-03 uchun umumiy Dars materiallari yorlig'i (MATERIALS moduli)
export function GroupMaterialsTab({
  groupId,
  canUpload = false,
  canDelete = false,
}: GroupMaterialsTabProps) {
  const queryClient = useQueryClient();
  const { hasFeature } = useAuth();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Material | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const materialsQuery = useQuery({
    queryKey: ['group-materials', groupId],
    queryFn: () => listGroupMaterialsApi(groupId, { size: 50 }),
    enabled: Number.isFinite(groupId) && groupId > 0 && hasFeature('MATERIALS'),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UploadMaterialValues>({
    resolver: zodResolver(uploadMaterialSchema),
    defaultValues: { title: '', description: '' },
  });

  const uploadMutation = useMutation({
    mutationFn: (values: UploadMaterialValues) =>
      uploadGroupMaterialApi(groupId, {
        title: values.title,
        description: values.description,
        file: file!,
        onProgress: setUploadProgress,
      }),
    onSuccess: () => {
      toast.success('Material yuklandi');
      void queryClient.invalidateQueries({ queryKey: ['group-materials', groupId] });
      reset();
      setFile(null);
      setFileError(null);
      setUploadProgress(null);
      setUploadOpen(false);
    },
    onError: (err) => {
      setUploadProgress(null);
      handleFormApiError(err, setError);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteMaterialApi(id),
    onSuccess: () => {
      toast.success("Material o'chirildi");
      void queryClient.invalidateQueries({ queryKey: ['group-materials', groupId] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(parseApiError(err).message),
  });

  const handleDownload = async (mat: Material) => {
    setDownloadingId(mat.id);
    try {
      await downloadAuthorizedFile(`/materials/${mat.id}/download`, mat.fileName);
    } catch (err) {
      toast.error(parseApiError(err).message);
    } finally {
      setDownloadingId(null);
    }
  };

  if (!hasFeature('MATERIALS')) {
    return <FeatureDisabledState />;
  }

  return (
    <div className="space-y-4">
      {canUpload && (
        <div className="flex justify-end">
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" />
            Material yuklash
          </Button>
        </div>
      )}

      {materialsQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : materialsQuery.isError ? (
        <ErrorState
          message={parseApiError(materialsQuery.error).message}
          onRetry={() => void materialsQuery.refetch()}
        />
      ) : (materialsQuery.data?.content.length ?? 0) === 0 ? (
        <EmptyState
          title="Hali materiallar yuklanmagan"
          description={
            canUpload
              ? "O'quvchilar uchun taqdimot, qo'llanma yoki fayllarni yuklang."
              : "O'qituvchi material yuklagach shu yerda ko'rinadi."
          }
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-border">
            {materialsQuery.data!.content.map((mat) => (
              <div
                key={mat.id}
                className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-primary-50 text-primary-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-text">{mat.title}</div>
                    {mat.description && (
                      <p className="mt-0.5 text-xs text-muted">{mat.description}</p>
                    )}
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted tabular-nums">
                      <span>{mat.fileName}</span>
                      <span>· {formatFileSize(mat.fileSize)}</span>
                      <span>· {formatDateTime(mat.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={downloadingId === mat.id}
                    onClick={() => void handleDownload(mat)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Yuklab olish
                  </Button>
                  {canDelete && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-danger hover:bg-danger-bg"
                      aria-label={`${mat.title} materialini o'chirish`}
                      onClick={() => setDeleteTarget(mat)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Material yuklash modali */}
      <Modal
        open={uploadOpen}
        onOpenChange={(next) => {
          if (!next) {
            reset();
            setFile(null);
            setFileError(null);
            setUploadProgress(null);
          }
          setUploadOpen(next);
        }}
        title="Dars materialini yuklash"
        footer={
          <>
            <Button variant="secondary" onClick={() => setUploadOpen(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" form="upload-material-form" loading={uploadMutation.isPending}>
              Yuklash
            </Button>
          </>
        }
      >
        <form
          id="upload-material-form"
          onSubmit={handleSubmit((values) => {
            if (!file) {
              setFileError('Fayl tanlanishi shart');
              return;
            }
            setFileError(null);
            uploadMutation.mutate(values);
          })}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Sarlavha"
            required
            placeholder="Masalan: 3-dars prezentatsiyasi"
            error={errors.title?.message}
            {...register('title')}
          />
          <div className="space-y-1.5">
            <label htmlFor="mat-desc" className="block text-sm font-medium text-text">
              Tavsif
            </label>
            <textarea
              id="mat-desc"
              rows={2}
              placeholder="Qisqacha izoh..."
              className="w-full rounded-control border border-border bg-surface p-3 text-sm text-text placeholder:text-muted"
              {...register('description')}
            />
          </div>
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-text">
              Fayl <span className="text-danger">*</span>
            </span>
            <FileDropzone
              file={file}
              onChange={(next) => {
                setFile(next);
                setFileError(null);
              }}
              maxSizeMb={20}
              uploadProgress={uploadProgress}
              error={fileError ?? undefined}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Materialni o'chirish"
        description={
          deleteTarget ? `"${deleteTarget.title}" materiali butunlay o'chiriladi.` : ''
        }
        confirmLabel="O'chirish"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
