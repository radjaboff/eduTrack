import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RequireFeature, RequireRole } from '@/app/RouteGuards';
import { AuthContext, type AuthContextValue } from '@/features/auth/useAuth';

// Test uchun AuthContext qiymatini yasovchi yordamchi
function renderWithAuth(authOverrides: Partial<AuthContextValue>, initialPath = '/protected') {
  const value: AuthContextValue = {
    user: {
      id: 4,
      centerId: 1,
      firstName: 'Valijon',
      lastName: 'Aliyev',
      phone: '+998903333333',
      role: 'STUDENT',
    },
    center: null,
    features: [
      { feature: 'ASSIGNMENTS', enabled: true },
      { feature: 'GRADES', enabled: false },
    ],
    isAuthenticated: true,
    isBootstrapping: false,
    login: async () => value.user!,
    logout: async () => {},
    hasFeature: (f) => {
      const found = value.features.find((item) => item.feature === f);
      return found ? found.enabled : true;
    },
    ...authOverrides,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/403" element={<div>403 Ruxsat yo‘q</div>} />
          <Route element={<RequireRole allowedRoles={['ADMIN']} />}>
            <Route path="/admin-only" element={<div>Admin sahifasi</div>} />
          </Route>
          <Route
            path="/grades-feature"
            element={
              <RequireFeature feature="GRADES">
                <div>Baholar kontenti</div>
              </RequireFeature>
            }
          />
          <Route
            path="/assignments-feature"
            element={
              <RequireFeature feature="ASSIGNMENTS">
                <div>Vazifalar kontenti</div>
              </RequireFeature>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

// Rol va modul (feature flag) guard'lari testlari (TZ 15.4)
describe('RequireRole va RequireFeature guardlari', () => {
  it("noto'g'ri rol bilan kirilganda /403 ga yo'naltiradi", () => {
    renderWithAuth({}, '/admin-only');
    expect(screen.getByText('403 Ruxsat yo‘q')).toBeInTheDocument();
  });

  it("o'chirilgan modul uchun qulf holatini ko'rsatadi", () => {
    renderWithAuth({}, '/grades-feature');
    expect(screen.getByText(/Bu modul markazingiz uchun yoqilmagan/i)).toBeInTheDocument();
  });

  it("yoqilgan modul uchun sahifa kontentini ko'rsatadi", () => {
    renderWithAuth({}, '/assignments-feature');
    expect(screen.getByText('Vazifalar kontenti')).toBeInTheDocument();
  });
});
