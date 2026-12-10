import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

// Ro'yxat yoki bo'lim bo'sh bo'lganda ko'rsatiladigan holat bloki (TZ 4.5)
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted ring-1 ring-inset ring-border">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-base font-semibold text-text">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

// Ma'lumot yuklashda xato yuz berganda qayta urinish tugmasi bilan ko'rsatiladigan blok (TZ 4.5)
export function ErrorState({
  message = "Ma'lumotlarni yuklashda xatolik yuz berdi",
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-text">Xatolik yuz berdi</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Qayta urinish
        </Button>
      )}
    </Card>
  );
}

// Markazda tegishli modul (feature flag) o'chirilganida ko'rsatiladigan qulf holati (TZ 3.6)
export function FeatureDisabledState({
  message = 'Bu modul markazingiz uchun yoqilmagan',
}: {
  message?: string;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-warning">
        <Lock className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-text">Modul o'chirilgan</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
    </Card>
  );
}
