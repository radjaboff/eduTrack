import { getInitials } from '@/lib/format';
import { cn } from '@/lib/utils';

// Avatar fon ranglari palitrasi (ID bo'yicha tanlanadi)
const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
];

export interface AvatarProps {
  id?: number;
  firstName?: string | null;
  lastName?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-14 w-14 text-lg',
};

// Ism va familiyaning bosh harflaridan tashkil topgan avatar komponenti (TZ 4.4)
export function Avatar({ id = 0, firstName, lastName, size = 'md', className }: AvatarProps) {
  const colorClass = AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
  const initials = getInitials(firstName, lastName);

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
        colorClass,
        SIZE_CLASSES[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
