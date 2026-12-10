import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMeApi, loginApi, logoutApi } from '@/api/auth.api';
import { getCurrentCenterApi, getCurrentCenterFeaturesApi } from '@/api/centers.api';
import { performTokenRefresh } from '@/api/client';
import {
  clearTokens,
  getRefreshToken,
  registerSessionExpiredHandler,
  saveTokenPair,
} from '@/api/tokenStore';
import type { Center, Feature, FeatureState, LoginRequest, Role, UserInfo } from '@/api/types';
import { AuthContext } from './useAuth';

// Butun ilova bo'ylab foydalanuvchi sessiyasi, markaz va feature flag'larni boshqaruvchi provider
export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [center, setCenter] = useState<Center | null>(null);
  const [features, setFeatures] = useState<FeatureState[]>([]);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  // Markaz foydalanuvchilari uchun markaz nomi va faol modullarni yuklaydi
  const loadCenterContext = useCallback(async (role: Role) => {
    if (role === 'SUPER_ADMIN') {
      setCenter(null);
      setFeatures([]);
      return;
    }

    const [featuresResult, centerResult] = await Promise.allSettled([
      getCurrentCenterFeaturesApi(),
      getCurrentCenterApi(),
    ]);

    if (featuresResult.status === 'fulfilled') {
      setFeatures(featuresResult.value);
    } else {
      setFeatures([]);
    }

    if (centerResult.status === 'fulfilled') {
      setCenter(centerResult.value);
    } else {
      setCenter(null);
    }
  }, []);

  // Refresh muvaffaqiyatsiz tugaganda sessiyani tozalab login sahifasiga yo'naltiradi
  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(null);
      setCenter(null);
      setFeatures([]);
      navigate('/login?reason=expired', { replace: true });
    });
  }, [navigate]);

  // Sahifa yangilanganda saqlangan refresh token orqali sessiyani jimgina tiklaydi (TZ 3.3, 6-band)
  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      const existingRefresh = getRefreshToken();
      if (!existingRefresh) {
        if (active) setIsBootstrapping(false);
        return;
      }

      try {
        await performTokenRefresh();
        const me = await getMeApi();
        if (!active) return;
        setUser(me);
        await loadCenterContext(me.role);
      } catch {
        clearTokens();
        if (active) {
          setUser(null);
          setCenter(null);
          setFeatures([]);
        }
      } finally {
        if (active) setIsBootstrapping(false);
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, [loadCenterContext]);

  // Telefon va parol bilan tizimga kiradi, tokenlarni va markaz modullarini saqlaydi
  const login = useCallback(
    async (payload: LoginRequest): Promise<UserInfo> => {
      const tokenResponse = await loginApi(payload);
      saveTokenPair(tokenResponse.accessToken, tokenResponse.refreshToken);
      setUser(tokenResponse.user);
      await loadCenterContext(tokenResponse.user.role);
      return tokenResponse.user;
    },
    [loadCenterContext],
  );

  // Serverdagi refresh tokenni bekor qiladi va foydalanuvchini /login ga qaytaradi
  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) {
        await logoutApi({ refreshToken });
      }
    } catch {
      // TZ 3.3: chiqishda xato bo'lsa ham e'tiborsiz qoldiriladi
    } finally {
      clearTokens();
      setUser(null);
      setCenter(null);
      setFeatures([]);
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  // Markazda berilgan modul yoqilgan yoki yo'qligini tekshiradi (ma'lumot bo'lmasa true qaytaradi)
  const hasFeature = useCallback(
    (feature: Feature): boolean => {
      if (features.length === 0) return true;
      const item = features.find((f) => f.feature === feature);
      return item ? item.enabled : true;
    },
    [features],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        center,
        features,
        isAuthenticated: Boolean(user),
        isBootstrapping,
        login,
        logout,
        hasFeature,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
