import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  Menu,
  MoreHorizontal,
  User as UserIcon,
  X,
} from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Avatar } from '@/components/ui/Avatar';
import { ROLE_LABELS } from '@/lib/enums';
import { cn } from '@/lib/utils';
import { getHomeRouteForRole, useAuth } from '@/features/auth/useAuth';
import { ROLE_NAVIGATION, type NavItem } from './navigation';

// Barcha himoyalangan sahifalar uchun umumiy responsive layout (desktop sidebar, planshet drawer, mobil bottom nav)
export function AppShell() {
  const { user, center, logout, hasFeature } = useAuth();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  // Yo'l o'zgarganda mobil va planshet menyularini yopadi
  useEffect(() => {
    setDrawerOpen(false);
    setMoreSheetOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  // Foydalanuvchi roliga va markaz feature flag'lariga mos menyu bandlarini ajratish
  const allItems = ROLE_NAVIGATION[user.role].filter(
    (item) => !item.feature || hasFeature(item.feature),
  );

  // Mobil pastki panelda ko'rsatiladigan bandlar (ko'pi bilan 4 ta + "Ko'proq" agar ortib qolsa)
  const pinnedMobileItems = allItems.filter((item) => item.showInMobileBar);
  const overflowItems = allItems.filter((item) => !pinnedMobileItems.includes(item));
  const hasMoreMenu = overflowItems.length > 0;
  const mobileBarItems: NavItem[] = pinnedMobileItems.slice(0, hasMoreMenu ? 4 : 5);

  const centerTitle =
    user.role === 'SUPER_ADMIN'
      ? 'EduTrack Platforma'
      : center?.name ?? "O'quv markaz";

  const homeRoute = getHomeRouteForRole(user.role);

  return (
    <div className="min-h-screen bg-bg text-text flex">
      {/* Desktop sidebar (lg va katta ekranlarda: 256px yoki yig'ilganda 72px) */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-border bg-sidebar transition-all duration-200',
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link to={homeRoute} className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-gradient-to-br from-blue-500 to-cyan text-white shadow-glow">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!sidebarCollapsed && (
              <span className="truncate text-base font-semibold tracking-tight text-text">
                EduTrack
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Yon menyuni kengaytirish' : "Yon menyuni yig'ish"}
            className="flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-white/5 hover:text-text"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Asosiy menyu">
          {allItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-primary-50 text-sky-300 ring-1 ring-inset ring-blue-400/30'
                      : 'text-muted hover:bg-white/5 hover:text-text',
                    sidebarCollapsed && 'justify-center px-2',
                  )
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Planshet drawer (md..lg ekranlar uchun chiqib-yopiladigan yon menyu) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 flex w-64 flex-col border-r border-border bg-sidebar shadow-modal">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link to={homeRoute} className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-control bg-gradient-to-br from-blue-500 to-cyan text-white shadow-glow">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <span className="text-base font-semibold text-text">EduTrack</span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Menyuni yopish"
                className="flex h-9 w-9 items-center justify-center rounded-control text-muted hover:bg-white/5 hover:text-text"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Planshet menyusi">
              {allItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-all',
                        isActive
                          ? 'bg-primary-50 text-sky-300 ring-1 ring-inset ring-blue-400/30'
                          : 'text-muted hover:bg-white/5 hover:text-text',
                      )
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Asosiy kontent ustuni (min-w-0 keng jadvallarda sahifa gorizontal scroll bo'lishini oldini oladi) */}
      <div
        className={cn(
          'flex min-h-screen min-w-0 flex-1 flex-col transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-64',
        )}
      >
        {/* Topbar (mobilda 56px, planshet/desktopda 64px) */}
        <header className="sticky top-0 z-20 flex h-14 md:h-16 items-center justify-between border-b border-border bg-sidebar/85 backdrop-blur-md px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {/* Planshetda drawer tugmasi (md..lg) */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Menyuni ochish"
              className="hidden md:flex lg:hidden h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-white/5 hover:text-text"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* Mobilda logotip ikonka */}
            <Link
              to={homeRoute}
              className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-control bg-gradient-to-br from-blue-500 to-cyan text-white shadow-glow"
              aria-label="Bosh sahifa"
            >
              <GraduationCap className="h-4 w-4" />
            </Link>
            <span className="truncate text-sm md:text-base font-semibold text-text">
              {centerTitle}
            </span>
          </div>

          {/* Foydalanuvchi menyusi (avatar, ism, rol, Profil, Chiqish) */}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                className="flex items-center gap-2.5 rounded-control px-2 py-1.5 text-left hover:bg-white/5 transition-colors"
                aria-label="Foydalanuvchi menyusi"
              >
                <Avatar id={user.id} firstName={user.firstName} lastName={user.lastName} size="sm" />
                <div className="hidden sm:block leading-tight">
                  <div className="text-sm font-medium text-text">
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="text-xs text-muted">{ROLE_LABELS[user.role]}</div>
                </div>
                <ChevronDown className="h-4 w-4 text-muted" />
              </button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={8}
                className="z-50 min-w-[200px] rounded-card border border-border bg-surface p-1.5 shadow-modal"
              >
                <div className="border-b border-border px-2.5 py-2 sm:hidden">
                  <div className="text-sm font-medium text-text">
                    {user.firstName} {user.lastName}
                  </div>
                  <div className="text-xs text-muted">{ROLE_LABELS[user.role]}</div>
                </div>
                <DropdownMenu.Item asChild>
                  <Link
                    to="/profile"
                    className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-text outline-none hover:bg-white/5"
                  >
                    <UserIcon className="h-4 w-4 text-muted" />
                    Profil
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-border" />
                <DropdownMenu.Item
                  onSelect={() => {
                    void logout();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-control px-2.5 py-2 text-sm text-danger outline-none hover:bg-danger-bg"
                >
                  <LogOut className="h-4 w-4" />
                  Chiqish
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </header>

        {/* Sahifa kontenti (maksimal kengligi 1280px, mobilda bottom-nav uchun pastki bo'shliq) */}
        <main className="flex-1 px-4 py-5 pb-24 md:px-6 md:py-6 md:pb-6">
          <div className="mx-auto w-full max-w-[1280px]">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobil pastki navigatsiya (md dan kichik ekranlarda, ko'pi bilan 5 ta band) */}
      <nav
        aria-label="Mobil pastki navigatsiya"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-sidebar/95 backdrop-blur-md px-1 md:hidden"
      >
        {mobileBarItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
                  isActive ? 'text-primary-600' : 'text-muted',
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-[72px]">{item.label}</span>
            </NavLink>
          );
        })}

        {hasMoreMenu && (
          <button
            type="button"
            onClick={() => setMoreSheetOpen((prev) => !prev)}
            className={cn(
              'flex flex-1 flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
              moreSheetOpen ? 'text-primary-600' : 'text-muted',
            )}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>Ko'proq</span>
          </button>
        )}
      </nav>

      {/* Mobil "Ko'proq" bo'limlari oynasi */}
      {moreSheetOpen && hasMoreMenu && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMoreSheetOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-x-0 bottom-16 rounded-t-card border-t border-border bg-surface p-4 shadow-modal">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-text">Boshqa bo'limlar</span>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                aria-label="Yopish"
                className="flex h-8 w-8 items-center justify-center rounded-control text-muted hover:bg-white/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {overflowItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-control border border-border px-3 py-3 text-sm font-medium',
                        isActive ? 'border-primary-600 bg-primary-50 text-primary-600' : 'text-text',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
