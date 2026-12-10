import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, GraduationCap, Info } from 'lucide-react';
import { handleFormApiError, parseApiError } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { getHomeRouteForRole, useAuth } from '@/features/auth/useAuth';
import { ROLE_LABELS } from '@/lib/enums';
import { MOCK_ACCOUNTS } from '@/mocks/data';

// Login formasi validatsiya sxemasi (TZ 4.7, 10)
const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+998\d{9}$/, "Telefon raqam +998 va 9 ta raqamdan iborat bo'lishi kerak"),
  password: z
    .string()
    .trim()
    .min(1, 'Parol kiritilishi shart')
    .min(8, "Parol kamida 8 belgidan iborat bo'lishi kerak")
    .max(72, "Parol 72 belgidan oshmasligi kerak"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

// C-01: Tizimga kirish sahifasi (mobilda butun ekran, desktopda markazlashtirilgan karta)
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [authBannerError, setAuthBannerError] = useState<string | null>(null);

  const isExpired = searchParams.get('reason') === 'expired';
  const useMocks = import.meta.env.VITE_USE_MOCKS === 'true';

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      phone: '',
      password: '',
    },
  });

  // Formani yuborib, muvaffaqiyatdan keyin roliga mos sahifaga yo'naltiradi
  const onSubmit = async (values: LoginFormValues) => {
    setAuthBannerError(null);
    try {
      const user = await login({
        phone: values.phone.trim(),
        password: values.password.trim(),
      });
      const returnTo = (location.state as { from?: string } | null)?.from;
      const target =
        returnTo && returnTo !== '/login' ? returnTo : getHomeRouteForRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.code === 'UNAUTHORIZED') {
        setAuthBannerError("Telefon yoki parol noto'g'ri");
        return;
      }
      if (parsed.code === 'ACCESS_DENIED') {
        setAuthBannerError("Akkaunt bloklangan yoki markaz to'xtatilgan");
        return;
      }
      handleFormApiError(err, setError);
    }
  };

  // Demo rejimda tez sinov uchun tanlangan rol login ma'lumotlarini to'ldiradi
  const fillDemoAccount = (phone: string, password: string) => {
    setValue('phone', phone, { shouldValidate: true });
    setValue('password', password, { shouldValidate: true });
    setAuthBannerError(null);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg md:flex md:items-center md:justify-center md:p-6">
      {/* Orqa fondagi o'tkir ko'k nur effekti */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[640px] -translate-x-1/2 rounded-full bg-blue-500/15 blur-3xl"
      />
      <div className="relative w-full min-h-screen md:min-h-0 md:max-w-[420px] bg-surface md:rounded-card md:border md:border-border md:shadow-modal p-6 md:p-8 flex flex-col justify-center">
        {/* Logo va sarlavha */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-card bg-gradient-to-br from-blue-500 to-cyan text-white shadow-glow">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Tizimga kirish</h1>
          <p className="mt-1 text-sm text-muted">
            EduTrack — o'quv markazlar boshqaruv platformasi
          </p>
        </div>

        {/* Sessiya muddati tugaganda ogohlantirish */}
        {isExpired && !authBannerError && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-control border border-amber-500/30 bg-warning-bg p-3 text-sm text-warning"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Sessiya tugadi, qayta kiring</span>
          </div>
        )}

        {/* 401 / 403 login xatosi banneri */}
        {authBannerError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-control border border-rose-500/30 bg-danger-bg p-3 text-sm text-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authBannerError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <PhoneInput
                label="Telefon raqam"
                required
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={errors.phone?.message}
                autoComplete="tel"
              />
            )}
          />

          <PasswordInput
            label="Parol"
            required
            placeholder="Parolingizni kiriting"
            error={errors.password?.message}
            autoComplete="current-password"
            {...register('password')}
          />

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Kirish
          </Button>
        </form>

        {/* Mock rejimi yoqilganda demo hisoblar tezkor ro'yxati */}
        {useMocks && (
          <div className="mt-6 rounded-control border border-border bg-bg p-3">
            <p className="mb-2 text-xs font-medium text-muted">
              Mock rejim (tezkor to'ldirish uchun bosing):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MOCK_ACCOUNTS.filter((acc) => !acc.blocked).map((acc) => (
                <button
                  key={acc.user.id}
                  type="button"
                  onClick={() => fillDemoAccount(acc.user.phone, acc.password)}
                  className="rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text hover:border-primary-600 hover:text-primary-600 transition-colors"
                >
                  {ROLE_LABELS[acc.user.role]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
