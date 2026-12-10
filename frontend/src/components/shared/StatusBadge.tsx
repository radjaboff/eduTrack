import type {
  AttendanceStatus,
  CenterStatus,
  CourseStatus,
  EnrollmentStatus,
  GroupStatus,
  UserStatus,
} from '@/api/types';
import { Badge } from '@/components/ui/Badge';
import {
  ATTENDANCE_STATUS_LABELS,
  CENTER_STATUS_LABELS,
  COURSE_STATUS_LABELS,
  ENROLLMENT_STATUS_LABELS,
  GROUP_STATUS_LABELS,
  USER_STATUS_LABELS,
} from '@/lib/enums';

// Markaz holati (ACTIVE / SUSPENDED) uchun standart rangli badge (TZ 4.6)
export function CenterStatusBadge({ status }: { status: CenterStatus }) {
  return (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'warning'}>
      {CENTER_STATUS_LABELS[status]}
    </Badge>
  );
}

// Foydalanuvchi holati (ACTIVE / BLOCKED) uchun standart rangli badge
export function UserStatusBadge({ status }: { status: UserStatus }) {
  return (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'danger'}>
      {USER_STATUS_LABELS[status]}
    </Badge>
  );
}

// Kurs holati (ACTIVE / ARCHIVED) uchun standart rangli badge
export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  return (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'muted'}>
      {COURSE_STATUS_LABELS[status]}
    </Badge>
  );
}

// Guruh holati (ACTIVE / FINISHED) uchun standart rangli badge
export function GroupStatusBadge({ status }: { status: GroupStatus }) {
  return (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'muted'}>
      {GROUP_STATUS_LABELS[status]}
    </Badge>
  );
}

// Guruhga yozilish holati (ACTIVE / LEFT) uchun standart rangli badge
export function EnrollmentStatusBadge({ status }: { status: EnrollmentStatus }) {
  return (
    <Badge variant={status === 'ACTIVE' ? 'success' : 'muted'}>
      {ENROLLMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

// Davomat holati (PRESENT / LATE / ABSENT) uchun standart rangli badge
export function AttendanceStatusBadge({ status }: { status: AttendanceStatus | null }) {
  if (!status) {
    return <Badge variant="muted">Belgilanmagan</Badge>;
  }
  const variant =
    status === 'PRESENT' ? 'success' : status === 'LATE' ? 'warning' : 'danger';
  return <Badge variant={variant}>{ATTENDANCE_STATUS_LABELS[status]}</Badge>;
}
