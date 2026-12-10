import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { parseApiError } from '@/api/errors';
import { listGroupsApi } from '@/api/groups.api';
import { getAttendanceReportApi, getRevenueReportApi } from '@/api/reports.api';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatCard } from '@/components/shared/StatCard';
import { EmptyState, ErrorState } from '@/components/shared/StateBlocks';
import { Tabs, type TabItem } from '@/components/shared/Tabs';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatMoney, formatPercent } from '@/lib/format';

// Standart sana oralig'ini hisoblash yordamchisi
function defaultDateRange(daysBack: number) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - daysBack);
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  };
}

// A-11: Davomat va Tushum bo'yicha kengaytirilgan hisobotlar sahifasi
export function ReportsPage() {
  const initial30 = defaultDateRange(30);
  const initial180 = defaultDateRange(180);

  // Davomat hisoboti filtrlari
  const [attFrom, setAttFrom] = useState(initial30.from);
  const [attTo, setAttTo] = useState(initial30.to);
  const [attGroupId, setAttGroupId] = useState('');

  // Tushum hisoboti filtrlari
  const [revFrom, setRevFrom] = useState(initial180.from);
  const [revTo, setRevTo] = useState(initial180.to);
  const [revGroupBy, setRevGroupBy] = useState<'day' | 'month'>('month');

  const groupsQuery = useQuery({
    queryKey: ['groups', { size: 100 }],
    queryFn: () => listGroupsApi({ size: 100 }),
  });

  const attQuery = useQuery({
    queryKey: ['report-attendance', { from: attFrom, to: attTo, groupId: attGroupId }],
    queryFn: () =>
      getAttendanceReportApi({
        from: attFrom,
        to: attTo,
        groupId: attGroupId ? Number(attGroupId) : undefined,
      }),
    enabled: Boolean(attFrom && attTo),
  });

  const revQuery = useQuery({
    queryKey: ['report-revenue', { from: revFrom, to: revTo, groupBy: revGroupBy }],
    queryFn: () =>
      getRevenueReportApi({
        from: revFrom,
        to: revTo,
        groupBy: revGroupBy,
      }),
    enabled: Boolean(revFrom && revTo),
  });

  const tabItems: TabItem[] = [
    {
      key: 'davomat',
      label: 'Davomat',
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                type="date"
                label="Dan"
                value={attFrom}
                onChange={(e) => setAttFrom(e.target.value)}
              />
              <Input
                type="date"
                label="Gacha"
                value={attTo}
                onChange={(e) => setAttTo(e.target.value)}
              />
              <Select
                label="Guruh"
                value={attGroupId}
                onChange={(e) => setAttGroupId(e.target.value)}
                placeholder="Barcha guruhlar"
                options={(groupsQuery.data?.content ?? []).map((g) => ({
                  value: String(g.id),
                  label: g.name,
                }))}
              />
            </div>
          </Card>

          {attQuery.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : attQuery.isError ? (
            <ErrorState
              message={parseApiError(attQuery.error).message}
              onRetry={() => void attQuery.refetch()}
            />
          ) : attQuery.data ? (
            <>
              <div className="max-w-xs">
                <StatCard
                  title="Umumiy o'rtacha davomat"
                  value={formatPercent(attQuery.data.averagePercent)}
                  tone="primary"
                />
              </div>

              {attQuery.data.groups.length === 0 ? (
                <EmptyState title="Tanlangan oraliq bo'yicha ma'lumot yo'q" />
              ) : (
                <>
                  <Card className="space-y-3">
                    <h2 className="text-base font-semibold text-text">
                      Guruhlar bo'yicha davomat foizi
                    </h2>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={attQuery.data.groups}>
                          <defs>
                            <linearGradient id="obsidianAttBar" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                              <stop offset="100%" stopColor="#06B6D4" stopOpacity={0.75} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#2A3E66" vertical={false} />
                          <XAxis dataKey="groupName" tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={{ stroke: '#2A3E66' }} tickLine={false} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={false} tickLine={false} />
                          <Tooltip
                            cursor={{ fill: 'rgba(59,130,246,0.08)' }}
                            contentStyle={{
                              backgroundColor: '#172542',
                              borderColor: '#2A3E66',
                              borderRadius: '10px',
                              color: '#F8FAFC',
                            }}
                            formatter={(val: number) => formatPercent(val)}
                          />
                          <Bar dataKey="percent" name="Davomat %" fill="url(#obsidianAttBar)" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-border bg-surface-2/80 text-xs font-semibold uppercase text-muted">
                            <th className="px-4 py-3">Guruh</th>
                            <th className="px-4 py-3">Bor</th>
                            <th className="px-4 py-3">Kech</th>
                            <th className="px-4 py-3">Yo'q</th>
                            <th className="px-4 py-3 text-right">Foiz</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border tabular-nums">
                          {attQuery.data.groups.map((g) => (
                            <tr key={g.groupId}>
                              <td className="px-4 py-3 font-medium text-text">{g.groupName}</td>
                              <td className="px-4 py-3 text-success">{g.presentCount}</td>
                              <td className="px-4 py-3 text-warning">{g.lateCount}</td>
                              <td className="px-4 py-3 text-danger">{g.absentCount}</td>
                              <td className="px-4 py-3 text-right font-semibold text-text">
                                {formatPercent(g.percent)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </>
              )}
            </>
          ) : null}
        </div>
      ),
    },
    {
      key: 'tushum',
      label: 'Tushum',
      content: (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Input
                type="date"
                label="Dan"
                value={revFrom}
                onChange={(e) => setRevFrom(e.target.value)}
              />
              <Input
                type="date"
                label="Gacha"
                value={revTo}
                onChange={(e) => setRevTo(e.target.value)}
              />
              <Select
                label="Guruhlash"
                value={revGroupBy}
                onChange={(e) => setRevGroupBy(e.target.value as 'day' | 'month')}
                options={[
                  { value: 'month', label: "Oylar bo'yicha" },
                  { value: 'day', label: "Kunlar bo'yicha" },
                ]}
              />
            </div>
          </Card>

          {revQuery.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : revQuery.isError ? (
            <ErrorState
              message={parseApiError(revQuery.error).message}
              onRetry={() => void revQuery.refetch()}
            />
          ) : revQuery.data ? (
            <>
              <div className="max-w-xs">
                <StatCard
                  title="Oraliq bo'yicha jami tushum"
                  value={formatMoney(revQuery.data.total)}
                  tone="success"
                />
              </div>

              {revQuery.data.items.length === 0 ? (
                <EmptyState title="Tanlangan oraliq bo'yicha tushum yo'q" />
              ) : (
                <>
                  <Card className="space-y-3">
                    <h2 className="text-base font-semibold text-text">Tushum dinamikasi</h2>
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={revQuery.data.items}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#2A3E66" vertical={false} />
                          <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={{ stroke: '#2A3E66' }} tickLine={false} />
                          <YAxis tick={{ fontSize: 12, fill: '#9DB0D1' }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#172542',
                              borderColor: '#2A3E66',
                              borderRadius: '10px',
                              color: '#F8FAFC',
                            }}
                            formatter={(val: number) => formatMoney(val)}
                          />
                          <Line
                            type="monotone"
                            dataKey="amount"
                            name="Tushum"
                            stroke="#3B82F6"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: '#3B82F6', strokeWidth: 0 }}
                            activeDot={{ r: 6, fill: '#06B6D4' }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>

                  <Card className="p-0 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-border bg-surface-2/80 text-xs font-semibold uppercase text-muted">
                            <th className="px-4 py-3">Davr</th>
                            <th className="px-4 py-3 text-right">Summa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border tabular-nums">
                          {revQuery.data.items.map((item) => (
                            <tr key={item.period}>
                              <td className="px-4 py-3 font-medium text-text">{item.period}</td>
                              <td className="px-4 py-3 text-right font-semibold text-text">
                                {formatMoney(item.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                </>
              )}
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hisobotlar"
        description="Markaz davomati va moliyaviy tushum tahlili"
      />
      <Tabs items={tabItems} defaultTab="davomat" />
    </div>
  );
}
