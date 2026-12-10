import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import type { Feature, Role } from '@/api/types';
import { FeatureDisabledState } from '@/components/shared/StateBlocks';
import { getHomeRouteForRole, useAuth } from '@/features/auth/useAuth';

// Sessiya tiklanayotganda ko'rsatiladigan kirish splash ekrani (TZ 3.3, 6-band)
export function AuthSplashScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-card bg-primary-600 text-white shadow-card">
        <GraduationCap className="h-6 w-6" />
      </div>
      <p className="mt-4 text-sm font-medium text-muted">EduTrack yuklanmoqda...</p>
    </div>
  );
}

// Faqat tizimga kirgan foydalanuvchilar uchun yo'l himoyachisi (kirmagan bo'lsa qaytish manzili bilan /login ga)
export function RequireAuth() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <AuthSplashScreen />;
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to="/login" state={{ from: returnTo }} replace />;
  }

  return <Outlet />;
}

// Ochiq (masalan /login) sahifalar uchun guard: kirgan bo'lsa o'z bosh sahifasiga o'tkazadi
export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { user, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <AuthSplashScreen />;
  }

  if (user) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

// Rol bo'yicha ruxsat tekshiruvchi guard (noto'g'ri rol -> /403)
export function RequireRole({ allowedRoles }: { allowedRoles: Role[] }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}

// Markaz moduli (feature flag) yoqilganini tekshiruvchi guard
export function RequireFeature({
  feature,
  message,
  children,
}: {
  feature: Feature;
  message?: string;
  children: ReactNode;
}) {
  const { hasFeature } = useAuth();

  if (!hasFeature(feature)) {
    return <FeatureDisabledState message={message} />;
  }

  return <>{children}</>;
}
