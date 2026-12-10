import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Layers,
  Plus,
  UserCheck,
  WalletCards,
} from 'lucide-react';
import { parseApiError } from '@/api/errors';
import { getDashboardApi } from '@/api/reports.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { CreateGroupDrawer } from '@/features/groups/CreateGroupDrawer';
import { ReceivePaymentModal } from '@/features/payments/ReceivePaymentModal';
import { CreateUserModal } from '@/features/users/UserModals';
import { PAYMENT_METHOD_LABELS } from '@/lib/enums';
import { formatDateTime, formatMoney, formatPercent } from '@/lib/format';

// A-01: Markaz administratori bosh sahifasi (6 ta StatCard, grafik, guruhlar to'liqligi, so'nggi to'lovlar)
export function AdminDashboardPage() {
  const [newStudentOpen, setNewStudentOpen] = useState(false);
  const [receivePayOpen, setReceivePayOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);

  const dashboardQuery = useQuery({
    queryKey: ['dashboard', 'ADMIN'],
    queryFn: getDashboardApi,
  });

  if (dashboardQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (dashboardQuery.isError) {
    return (
      <ErrorState
        message={parseApiError(dashboardQuery.error).message}
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  const data = dashboardQuery.data;
  if (!data || data.role !== 'ADMIN') return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bosh sahifa"
        description="Markaz bo'yicha asosiy ko'rsatkichlar va tezkor amallar"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setNewStudentOpen(true)}>
              <Plus className="h-4 w-4" />
              O'quvchi
            </Button>
            <Button variant="secondary" onClick={() => setNewGroupOpen(true)}>
              <Plus className="h-4 w-4" />
              Guruh
            </Button>
            <Button onClick={() => setReceivePayOpen(true)}>
              <Plus className="h-4 w-4" />
              To'lov qabul qilish
            </Button>
          </div>
        }
      />

      {/* 6 ta StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="O'quvchilar"
          value={data.studentsCount}
          icon={<GraduationCap className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="O'qituvchilar"
          value={data.teachersCount}
          icon={<UserCheck className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="Faol guruhlar"
          value={data.activeGroupsCount}
          icon={<Layers className="h-5 w-5" />}
          tone="primary"
        />
        <StatCard
          title="Oylik tushum"
          value={formatMoney(data.monthRevenue, data.currency)}
          icon={<CreditCard className="h-5 w-5" />}
          tone="success"
        />
        <StatCard
          title="Qarzdorlar"
          value={`${data.debtorsCount} ta`}
          subtitle={`Umumiy qarz: ${formatMoney(data.totalDebt, data.currency)}`}
          icon={<WalletCards className="h-5 w-5" />}
          tone={data.debtorsCount > 0 ? 'danger' : 'success'}
        />
        <StatCard
          title="O'rtacha davomat (30 kun)"
          value={formatPercent(data.averageAttendancePercent)}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone="success"
        />
      </div>

      {/* Oxirgi 6 oy tushumi va Guruhlar to'liqligi */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="space-y-3 lg:col-span-2">
          <h2 className="text-base font-semibold text-text">Oxirgi 6 oy tushumi</h2>
          {data.revenueByMonth.length === 0 ? (
            <EmptyState title="Tushum ma'lumotlari yo'q" />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.revenueByMonth}>
                  <defs>
                    <linearGradient id="obsidianRevenueBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                      <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.75} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2A3E66" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={{ stroke: '#2A3E66' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                    contentStyle={{
                      backgroundColor: '#172542',
                      borderColor: '#2A3E66',
                      borderRadius: '10px',
                      color: '#F8FAFC',
                    }}
                    labelStyle={{ color: '#9DB0D1' }}
                    formatter={(val: number) => formatMoney(val, data.currency)}
                  />
                  <Bar dataKey="amount" name="Tushum" fill="url(#obsidianRevenueBar)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-text">Guruhlar to'liqligi</h2>
            <Link to="/admin/groups" className="text-xs font-medium text-primary-600 hover:underline">
              Barchasi
            </Link>
          </div>
          {data.groupFill.length === 0 ? (
            <p className="text-sm text-muted">Faol guruhlar yo'q</p>
          ) : (
            <div className="space-y-3.5">
              {data.groupFill.map((g) => {
                const percent = g.max > 0 ? (g.enrolled / g.max) * 100 : 0;
                return (
                  <Link
                    key={g.groupId}
                    to={`/admin/groups/${g.groupId}`}
                    className="block space-y-1.5 hover:opacity-85 transition-opacity"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text">{g.groupName}</span>
                      <span className="text-muted tabular-nums">
                        {g.enrolled} / {g.max}
                      </span>
                    </div>
                    <ProgressBar value={percent} tone="primary" />
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* So'nggi to'lovlar (5 ta) */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-text">So'nggi to'lovlar</h2>
          <Link to="/admin/payments" className="text-xs font-medium text-primary-600 hover:underline">
            Barcha to'lovlar
          </Link>
        </div>
        {data.recentPayments.length === 0 ? (
          <p className="text-sm text-muted">Hali to'lovlar kiritilmagan</p>
        ) : (
          <div className="divide-y divide-border">
            {data.recentPayments.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <div className="font-medium text-text">{p.student.fullName}</div>
                  <div className="text-xs text-muted">
                    {p.group.name} · {formatDateTime(p.paidAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{PAYMENT_METHOD_LABELS[p.method]}</Badge>
                  <span className="font-semibold text-text tabular-nums">
                    {formatMoney(p.amount, data.currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <CreateUserModal
        role="STUDENT"
        title="Yangi o'quvchi qo'shish"
        open={newStudentOpen}
        onOpenChange={setNewStudentOpen}
      />
      <ReceivePaymentModal open={receivePayOpen} onOpenChange={setReceivePayOpen} />
      <CreateGroupDrawer open={newGroupOpen} onOpenChange={setNewGroupOpen} />
    </div>
  );
}
