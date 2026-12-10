import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getHomeRouteForRole, useAuth } from '@/features/auth/useAuth';

// C-03: Ruxsat yo'q (403) sahifasi
export function ForbiddenPage() {
  const { user } = useAuth();
  const homePath = user ? getHomeRouteForRole(user.role) : '/login';

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <Card className="w-full max-w-md text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-warning">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-warning">403</p>
        <h1 className="mt-1 text-2xl font-semibold text-text">Ruxsat yo'q</h1>
        <p className="mt-2 text-sm text-muted">
          Sizda bu sahifani ko'rish uchun kerakli huquq mavjud emas.
        </p>
        <Link to={homePath} className="mt-5 block">
          <Button className="w-full">Bosh sahifaga qaytish</Button>
        </Link>
      </Card>
    </div>
  );
}
