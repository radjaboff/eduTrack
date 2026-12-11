import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, PauseCircle, Pencil, Phone, PlayCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import {
  getCenterByIdApi,
  getCenterFeaturesApi,
  updateCenterFeaturesApi,
  updateCenterStatusApi,
} from '@/api/centers.api';
import { parseApiError } from '@/api/errors';
import type { CenterStatus, Feature } from '@/api/types';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { CenterStatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { EditCenterModal } from '@/features/centers/EditCenterModal';
import { FEATURE_LABELS } from '@/lib/enums';
import { formatDateTime, formatPhone } from '@/lib/format';

// Barcha 6 ta feature flag tartiblangan ro'yxati
const ALL_FEATURES: Feature[] = [
  'MATERIALS',
  'ASSIGNMENTS',
  'GRADES',
  'PARENT_PORTAL',
  'REPORTS_ADVANCED',
  'NOTIFICATIONS',
];

// O'quv markazlariga tez tarif qo'llash uchun tayyor shablonlar
const FEATURE_PLAN_PRESETS: Array<{
  key: string;
  label: string;
  enabled: Feature[];
}> = [
  { key: 'START', label: 'Start (Bazaviy)', enabled: [] },
  { key: 'STANDARD', label: 'Standart', enabled: ['MATERIALS', 'ASSIGNMENTS', 'GRADES'] },
  { key: 'PRO', label: "Pro (To'liq)", enabled: ALL_FEATURES },
];

// S-02: Markaz ma'lumotlari, holati va modullarini (feature flag) boshqarish sahifasi
export function CenterDetailPage() {
  const { id } = useParams();
  const centerId = Number(id);
  const queryClient = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);
  const [draftFeatures, setDraftFeatures] = useState<Partial<Record<Feature, boolean>>>({});

  const centerQuery = useQuery({
    queryKey: ['center', centerId],
    queryFn: () => getCenterByIdApi(centerId),
    enabled: Number.isFinite(centerId) && centerId > 0,
  });

  const featuresQuery = useQuery({
    queryKey: ['center', centerId, 'features'],
    queryFn: () => getCenterFeaturesApi(centerId),
    enabled: Number.isFinite(centerId) && centerId > 0,
  });

  // Serverdan modullar yuklanganda lokal Switch holatini sinxronlaydi
  useEffect(() => {
    if (!featuresQuery.data) return;
    const map: Partial<Record<Feature, boolean>> = {};
    featuresQuery.data.forEach((item) => {
      map[item.feature] = item.enabled;
    });
    setDraftFeatures(map);
  }, [featuresQuery.data]);

  // Faqat serverdagi qiymatidan farq qiladigan modullarni ajratib beradi (TZ S-02)
  const changedFeatures = useMemo(() => {
    if (!featuresQuery.data) return {};
    const diff: Partial<Record<Feature, boolean>> = {};
    featuresQuery.data.forEach((item) => {
      const nextVal = draftFeatures[item.feature];
      if (nextVal !== undefined && nextVal !== item.enabled) {
        diff[item.feature] = nextVal;
      }
    });
    return diff;
  }, [featuresQuery.data, draftFeatures]);

  const hasFeatureChanges = Object.keys(changedFeatures).length > 0;

  // Holatni yangilash mutatsiyasi
  const statusMutation = useMutation({
    mutationFn: (status: CenterStatus) => updateCenterStatusApi(centerId, status),
    onSuccess: (updated) => {
      toast.success(
        updated.status === 'ACTIVE' ? 'Markaz faollashtirildi' : "Markaz to'xtatildi",
      );
      void queryClient.invalidateQueries({ queryKey: ['center', centerId] });
      void queryClient.invalidateQueries({ queryKey: ['centers'] });
      setConfirmSuspendOpen(false);
    },
    onError: (err) => {
      toast.error(parseApiError(err).message);
    },
  });

  // Modullarni saqlash mutatsiyasi (faqat o'zgargan modullarni yuboradi)
  const featuresMutation = useMutation({
    mutationFn: () => updateCenterFeaturesApi(centerId, { features: changedFeatures }),
    onSuccess: () => {
      toast.success('Markaz modullari yangilandi');
      void queryClient.invalidateQueries({ queryKey: ['center', centerId, 'features'] });
    },
    onError: (err) => {
      toast.error(parseApiError(err).message);
    },
  });

  if (!Number.isFinite(centerId) || centerId <= 0) {
    return (
      <EmptyState
        title="Markaz topilmadi"
        description="Noto'g'ri markaz identifikatori ko'rsatilgan."
        action={
          <Link to="/super/centers">
            <Button variant="secondary">Markazlar ro'yxatiga qaytish</Button>
          </Link>
        }
      />
    );
  }

  if (centerQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (centerQuery.isError) {
    const parsed = parseApiError(centerQuery.error);
    if (parsed.code === 'NOT_FOUND') {
      return (
        <EmptyState
          title="Markaz topilmadi"
          description="So'ralgan o'quv markaz mavjud emas."
          action={
            <Link to="/super/centers">
              <Button variant="secondary">Markazlar ro'yxatiga qaytish</Button>
            </Link>
          }
        />
      );
    }
    return <ErrorState message={parsed.message} onRetry={() => void centerQuery.refetch()} />;
  }

  const center = centerQuery.data;
  if (!center) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title={center.name}
        backTo="/super/centers"
        backLabel="Markazlar ro'yxati"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* 1-karta: Markaz ma'lumotlari */}
        <Card className="lg:col-span-2 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-text">Markaz ma'lumoti</h2>
              <p className="mt-0.5 text-xs text-muted">
                Yaratilgan: <span className="tabular-nums">{formatDateTime(center.createdAt)}</span>
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Tahrirlash
            </Button>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted">Nomi</dt>
              <dd className="mt-1 text-sm font-medium text-text">{center.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted">Telefon</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm text-text tabular-nums">
                <Phone className="h-3.5 w-3.5 text-muted" />
                {formatPhone(center.phone)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-muted">Manzil</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm text-text">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" />
                {center.address || "Manzil ko'rsatilmagan"}
              </dd>
            </div>
          </dl>
        </Card>

        {/* 2-karta: Holat va faollashtirish/to'xtatish */}
        <Card className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-text">Markaz holati</h2>
            <p className="mt-1 text-sm text-muted">
              Markaz faol bo'lsa, uning barcha xodimlari va o'quvchilari tizimga kira oladi.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-bg px-3.5 py-3">
            <span className="text-sm font-medium text-text">Joriy holat</span>
            <CenterStatusBadge status={center.status} />
          </div>

          {center.status === 'ACTIVE' ? (
            <Button
              variant="danger"
              className="w-full"
              loading={statusMutation.isPending}
              onClick={() => setConfirmSuspendOpen(true)}
            >
              <PauseCircle className="h-4 w-4" />
              To'xtatish
            </Button>
          ) : (
            <Button
              variant="primary"
              className="w-full"
              loading={statusMutation.isPending}
              onClick={() => statusMutation.mutate('ACTIVE')}
            >
              <PlayCircle className="h-4 w-4" />
              Faollashtirish
            </Button>
          )}
        </Card>
      </div>

      {/* 3-karta: Modullar (feature flag) */}
      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-text">Modullar (Feature flags)</h2>
            <p className="mt-0.5 text-sm text-muted">
              O'chirilgan modul markaz foydalanuvchilariga ko'rinmaydi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FEATURE_PLAN_PRESETS.map((preset) => (
              <Button
                key={preset.key}
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  const next: Partial<Record<Feature, boolean>> = {};
                  ALL_FEATURES.forEach((f) => {
                    next[f] = preset.enabled.includes(f);
                  });
                  setDraftFeatures(next);
                }}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              disabled={!hasFeatureChanges}
              loading={featuresMutation.isPending}
              onClick={() => featuresMutation.mutate()}
            >
              <Save className="h-4 w-4" />
              Saqlash
            </Button>
          </div>
        </div>

        {featuresQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-14 w-full" />
            ))}
          </div>
        ) : featuresQuery.isError ? (
          <ErrorState
            message={parseApiError(featuresQuery.error).message}
            onRetry={() => void featuresQuery.refetch()}
          />
        ) : (
          <div className="divide-y divide-border rounded-card border border-border">
            {ALL_FEATURES.map((feature) => {
              const info = FEATURE_LABELS[feature];
              const checked = Boolean(draftFeatures[feature]);
              return (
                <div
                  key={feature}
                  className="flex items-center justify-between gap-4 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-text">{info.label}</div>
                    <div className="text-xs text-muted">{info.description}</div>
                  </div>
                  <Switch
                    checked={checked}
                    aria-label={info.label}
                    onCheckedChange={(next) =>
                      setDraftFeatures((prev) => ({
                        ...prev,
                        [feature]: next,
                      }))
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Markaz ma'lumotlarini tahrirlash modali */}
      <EditCenterModal center={center} open={editOpen} onOpenChange={setEditOpen} />

      {/* Markazni to'xtatish tasdiq oynasi */}
      <ConfirmDialog
        open={confirmSuspendOpen}
        onOpenChange={setConfirmSuspendOpen}
        title={`${center.name} markazini to'xtatish`}
        description="To'xtatilgan markaz foydalanuvchilari tizimga kira olmaydi"
        confirmLabel="To'xtatish"
        variant="danger"
        loading={statusMutation.isPending}
        onConfirm={() => statusMutation.mutate('SUSPENDED')}
      />
    </div>
  );
}
