import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Tailwind CSS klasslarini xavfsiz birlashtiruvchi yordamchi funksiya
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
