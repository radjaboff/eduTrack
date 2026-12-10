import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Home,
  Layers,
  Settings,
  UserCheck,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import type { Feature, Role } from '@/api/types';

// Navigatsiya menyu bandi tavsifi
export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  feature?: Feature;
  showInMobileBar?: boolean;
}

// Har bir rol uchun sidebar va mobil menyu bandlari (TZ 5-bo'lim)
export const ROLE_NAVIGATION: Record<Role, NavItem[]> = {
  SUPER_ADMIN: [
    {
      label: 'Markazlar',
      to: '/super/centers',
      icon: Building2,
      showInMobileBar: true,
    },
  ],
  ADMIN: [
    { label: 'Bosh sahifa', to: '/admin/dashboard', icon: Home, showInMobileBar: true },
    { label: "O'quvchilar", to: '/admin/students', icon: GraduationCap, showInMobileBar: true },
    { label: "O'qituvchilar", to: '/admin/teachers', icon: UserCheck },
    { label: 'Ota-onalar', to: '/admin/parents', icon: Users },
    { label: 'Kurslar', to: '/admin/courses', icon: BookOpen },
    { label: 'Guruhlar', to: '/admin/groups', icon: Layers, showInMobileBar: true },
    { label: "To'lovlar", to: '/admin/payments', icon: CreditCard, showInMobileBar: true },
    { label: 'Qarzdorlar', to: '/admin/debtors', icon: WalletCards },
    { label: 'Hisobotlar', to: '/admin/reports', icon: BarChart3 },
    { label: 'Sozlamalar', to: '/admin/settings', icon: Settings },
  ],
  TEACHER: [
    { label: 'Bosh sahifa', to: '/teacher/dashboard', icon: Home, showInMobileBar: true },
    { label: 'Guruhlarim', to: '/teacher/groups', icon: Layers, showInMobileBar: true },
  ],
  STUDENT: [
    { label: 'Bosh sahifa', to: '/student/dashboard', icon: Home, showInMobileBar: true },
    { label: 'Guruhlarim', to: '/student/groups', icon: Layers, showInMobileBar: true },
    {
      label: 'Vazifalar',
      to: '/student/assignments',
      icon: ClipboardList,
      feature: 'ASSIGNMENTS',
      showInMobileBar: true,
    },
    { label: 'Davomat', to: '/student/attendance', icon: CalendarCheck, showInMobileBar: true },
    {
      label: 'Baholar',
      to: '/student/grades',
      icon: BarChart3,
      feature: 'GRADES',
    },
    { label: "To'lovlar", to: '/student/payments', icon: CreditCard },
  ],
  PARENT: [
    { label: 'Bosh sahifa', to: '/parent/dashboard', icon: Home, showInMobileBar: true },
    {
      label: 'Farzandlarim',
      to: '/parent/children',
      icon: Users,
      feature: 'PARENT_PORTAL',
      showInMobileBar: true,
    },
  ],
};
