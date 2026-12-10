import { createContext, useContext } from 'react';
import type { Center, Feature, FeatureState, LoginRequest, Role, UserInfo } from '@/api/types';

// Auth konteksti qaytaradigan qiymatlar turi
export interface AuthContextValue {
  user: UserInfo | null;
  center: Center | null;
  features: FeatureState[];
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (payload: LoginRequest) => Promise<UserInfo>;
  logout: () => Promise<void>;
  hasFeature: (feature: Feature) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

// Kirgan foydalanuvchining roliga mos bosh sahifa yo'lini qaytaradi (TZ 3.3, 8-band)
export function getHomeRouteForRole(role: Role): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/super/centers';
    case 'ADMIN':
      return '/admin/dashboard';
    case 'TEACHER':
      return '/teacher/dashboard';
    case 'STUDENT':
      return '/student/dashboard';
    case 'PARENT':
      return '/parent/dashboard';
  }
}

// Auth kontekstidan foydalanish hook'i
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth faqat AuthProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
