import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState } from './StateBlocks';

// Jadval ustuni ta'rifi
export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortField?: string;
  className?: string;
  render: (row: T) => ReactNode;
}

// Saralash holati
export interface SortState {
  field: string;
  direction: 'asc' | 'desc';
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  renderMobileCard: (row: T) => ReactNode;
  renderActions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  sort?: SortState;
  onSortChange?: (next: SortState) => void;
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
  onPageChange?: (nextPage: number) => void;
}

// Saralash, sahifalash, skeleton, bo'sh/xato holat va mobil karta ko'rinishiga ega jadval (TZ 3.4, 4.3-4.5)
export function DataTable<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  renderActions,
  onRowClick,
  isLoading = false,
  isFetching = false,
  isError = false,
  errorMessage,
  onRetry,
  emptyTitle = "Ma'lumot topilmadi",
  emptyDescription,
  emptyAction,
  sort,
  onSortChange,
  page = 0,
  size = 20,
  totalElements = 0,
  totalPages = 0,
  onPageChange,
}: DataTableProps<T>) {
  // Ustun sarlavhasi bosilganda saralash yo'nalishini almashtiradi
  const handleSortClick = (field: string) => {
    if (!onSortChange) return;
    if (sort?.field === field) {
      onSortChange({
        field,
        direction: sort.direction === 'asc' ? 'desc' : 'asc',
      });
    } else {
      onSortChange({ field, direction: 'asc' });
    }
  };

  if (isLoading) {
    return (
      <Card className="p-0 overflow-hidden">
        <div className="space-y-3 p-4 md:p-6">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-11 w-full" />
          ))}
        </div>
      </Card>
    );
  }

  if (isError) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  const fromIndex = totalElements === 0 ? 0 : page * size + 1;
  const toIndex = Math.min((page + 1) * size, totalElements);

  return (
    <div className="space-y-3">
      {/* Desktop va planshet jadval ko'rinishi */}
      <Card className="relative hidden overflow-hidden p-0 md:block">
        {isFetching && (
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-primary-100">
            <div className="h-full w-1/3 animate-pulse bg-primary-600" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-2/80 text-xs font-semibold uppercase tracking-wide text-muted">
                {columns.map((col) => {
                  const isSorted = Boolean(col.sortField && sort?.field === col.sortField);
                  return (
                    <th key={col.key} className={cn('px-4 py-3', col.className)}>
                      {col.sortField && onSortChange ? (
                        <button
                          type="button"
                          onClick={() => handleSortClick(col.sortField!)}
                          className="inline-flex items-center gap-1 hover:text-text transition-colors"
                        >
                          <span>{col.header}</span>
                          {isSorted ? (
                            sort?.direction === 'asc' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-primary-600" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-primary-600" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
                {renderActions && <th className="px-4 py-3 text-right">Amallar</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((row) => (
                <tr
                  key={getRowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors hover:bg-white/[0.03]',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cn('px-4 py-3.5 align-middle', col.className)}>
                      {col.render(row)}
                    </td>
                  ))}
                  {renderActions && (
                    <td
                      className="px-4 py-3.5 text-right align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {renderActions(row)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobil karta ro'yxati (360px - md gacha, TZ 4.3) */}
      <div className="relative space-y-3 md:hidden">
        {isFetching && (
          <div className="h-0.5 w-full overflow-hidden rounded bg-primary-100">
            <div className="h-full w-1/3 animate-pulse bg-primary-600" />
          </div>
        )}
        {data.map((row) => (
          <Card
            key={getRowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(onRowClick && 'cursor-pointer active:bg-white/[0.04]')}
          >
            {renderMobileCard(row)}
            {renderActions && (
              <div
                className="mt-3 flex justify-end border-t border-border pt-3"
                onClick={(e) => e.stopPropagation()}
              >
                {renderActions(row)}
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Sahifalash paneli */}
      {onPageChange && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm sm:flex-row">
          <span className="text-xs text-muted tabular-nums">
            Jami {totalElements} tadan {fromIndex}–{toIndex} ko'rsatilmoqda
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
              aria-label="Oldingi sahifa"
            >
              <ChevronLeft className="h-4 w-4" />
              Oldingi
            </Button>
            <span className="px-2 text-xs font-medium text-text tabular-nums">
              {page + 1} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Keyingi sahifa"
            >
              Keyingi
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
