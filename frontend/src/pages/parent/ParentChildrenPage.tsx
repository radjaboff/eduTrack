import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { listMyChildrenApi } from '@/api/users.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { EmptyState, ErrorState, FeatureDisabledState } from '@/components/shared/StateBlocks';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/features/auth/useAuth';
import { formatPhone } from '@/lib/format';

// Ota-onaning farzandlar ro'yxati sahifasi (/parent/children)
export function ParentChildrenPage() {
  const { hasFeature } = useAuth();

  const childrenQuery = useQuery({
    queryKey: ['my-children'],
    queryFn: listMyChildrenApi,
    enabled: hasFeature('PARENT_PORTAL'),
  });

  if (!hasFeature('PARENT_PORTAL')) {
    return <FeatureDisabledState message="Ota-ona kabineti markazingiz uchun yoqilmagan" />;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Farzandlarim"
        description="Farzandingizni tanlab davomat, baho va to'lov ma'lumotlarini ko'ring"
      />

      {childrenQuery.isLoading ? (
        <Skeleton className="h-44 w-full" />
      ) : childrenQuery.isError ? (
        <ErrorState
          message={parseApiError(childrenQuery.error).message}
          onRetry={() => void childrenQuery.refetch()}
        />
      ) : (childrenQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Farzandingiz hali bog'lanmagan"
          description="Farzandingiz hali bog'lanmagan, markaz administratoriga murojaat qiling."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {childrenQuery.data!.map((child) => (
            <Link key={child.id} to={`/parent/children/${child.id}`}>
              <Card className="flex items-center gap-3.5 hover:border-primary-600 transition-colors">
                <Avatar
                  id={child.id}
                  firstName={child.firstName}
                  lastName={child.lastName}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="truncate font-semibold text-text">
                    {child.firstName} {child.lastName}
                  </div>
                  <div className="text-xs text-muted tabular-nums">{formatPhone(child.phone)}</div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
