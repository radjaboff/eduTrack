import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { cn } from '@/lib/utils';

export interface TabItem {
  key: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  defaultTab?: string;
  paramName?: string;
}

// URL query (?tab=...) bilan sinxron yorliqlar (Tabs) komponenti (TZ 4.4)
export function Tabs({ items, defaultTab, paramName = 'tab' }: TabsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const fallback = defaultTab ?? items[0]?.key ?? '';
  const rawTab = searchParams.get(paramName);
  const activeKey = items.some((t) => t.key === rawTab) ? rawTab! : fallback;

  // Yorliq tanlanganda URL query parametrini yangilaydi
  const selectTab = (key: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(paramName, key);
      return next;
    });
  };

  const activeItem = items.find((t) => t.key === activeKey) ?? items[0];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Bo'lim yorliqlari"
        className="flex gap-1 overflow-x-auto border-b border-border pb-px"
      >
        {items.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.key)}
              className={cn(
                'shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                isActive
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-muted hover:text-text',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">{activeItem?.content}</div>
    </div>
  );
}
