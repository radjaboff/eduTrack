import type {
  GroupStatus,
  ISODate,
  ISOInstant,
  ISOTime,
  PaymentMethod,
  PaymentModel,
  ScheduleSlot,
} from './types';

// TZ 13.3 bo'yicha rejalashtirilgan (mock) API tiplari

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export interface StudentGroupItem {
  enrollmentId: number;
  enrolledAt: ISOInstant;
  group: {
    id: number;
    name: string;
    courseName: string;
    teacher: { id: number; fullName: string };
    schedule: ScheduleSlot[];
    startDate: ISODate;
    endDate: ISODate | null;
    status: GroupStatus;
  };
}

export type StudentAssignmentStatus = 'PENDING' | 'SUBMITTED' | 'GRADED';

export interface StudentAssignmentItem {
  assignmentId: number;
  title: string;
  groupId: number;
  groupName: string;
  deadline: ISOInstant;
  deadlinePassed: boolean;
  maxScore: number;
  weight: number;
  status: StudentAssignmentStatus;
  submission: {
    id: number;
    late: boolean;
    graded: boolean;
    submittedAt: ISOInstant;
    score: number | null;
  } | null;
}

export interface Material {
  id: number;
  groupId: number;
  title: string;
  description: string | null;
  fileName: string;
  fileSize: number;
  uploadedBy: { id: number; fullName: string };
  createdAt: ISOInstant;
}

export interface Payment {
  id: number;
  student: { id: number; fullName: string };
  group: { id: number; name: string };
  amount: number;
  method: PaymentMethod;
  paidAt: ISOInstant;
  note: string | null;
  createdAt: ISOInstant;
}

export interface CreatePaymentRequest {
  studentId: number;
  groupId: number;
  amount: number;
  method: PaymentMethod;
  paidAt?: ISOInstant;
  note?: string;
}

export interface StudentPayments {
  student: { id: number; fullName: string };
  totalPaid: number;
  items: Payment[];
}

export interface DebtGroupItem {
  groupId: number;
  groupName: string;
  courseName: string;
  paymentModel: PaymentModel;
  expected: number;
  paid: number;
  debt: number;
}

export interface Debt {
  student: { id: number; fullName: string };
  currency: string;
  groups: DebtGroupItem[];
  totalExpected: number;
  totalPaid: number;
  totalDebt: number;
}

export interface Debtor {
  student: { id: number; fullName: string; phone: string };
  groupId: number;
  groupName: string;
  expected: number;
  paid: number;
  debt: number;
  lastPaymentAt: ISOInstant | null;
}

export interface SuperAdminDashboard {
  role: 'SUPER_ADMIN';
  centersCount: number;
  activeCentersCount: number;
  suspendedCentersCount: number;
  usersCount: number;
  groupsCount: number;
}

export interface AdminDashboard {
  role: 'ADMIN';
  studentsCount: number;
  teachersCount: number;
  activeGroupsCount: number;
  monthRevenue: number;
  currency: string;
  debtorsCount: number;
  totalDebt: number;
  averageAttendancePercent: number;
  revenueByMonth: { month: string; amount: number }[];
  groupFill: { groupId: number; groupName: string; enrolled: number; max: number }[];
  recentPayments: Payment[];
}

export interface TeacherDashboard {
  role: 'TEACHER';
  groupsCount: number;
  studentsCount: number;
  pendingSubmissionsCount: number;
  todayLessons: {
    groupId: number;
    groupName: string;
    startTime: ISOTime;
    endTime: ISOTime;
    lessonId: number | null;
  }[];
  groups: {
    groupId: number;
    groupName: string;
    enrolledCount: number;
    averageAttendancePercent: number;
    averageGradePercent: number;
  }[];
}

export interface StudentDashboard {
  role: 'STUDENT';
  attendancePercent: number;
  averageGradePercent: number;
  totalDebt: number;
  currency: string;
  groups: { groupId: number; groupName: string }[];
  upcomingAssignments: {
    assignmentId: number;
    title: string;
    groupName: string;
    deadline: ISOInstant;
    submitted: boolean;
  }[];
}

export interface ParentDashboard {
  role: 'PARENT';
  children: {
    studentId: number;
    fullName: string;
    attendancePercent: number;
    averageGradePercent: number;
    totalDebt: number;
    currency: string;
  }[];
}

export type Dashboard =
  | SuperAdminDashboard
  | AdminDashboard
  | TeacherDashboard
  | StudentDashboard
  | ParentDashboard;

export interface GroupStatistics {
  group: { id: number; name: string };
  enrolledCount: number;
  maxStudents: number;
  averageAttendancePercent: number;
  averageGradePercent: number;
  students: {
    studentId: number;
    fullName: string;
    attendancePercent: number;
    averageGradePercent: number;
    markedLessons: number;
  }[];
}

export interface AttendanceReport {
  from: ISODate;
  to: ISODate;
  averagePercent: number;
  groups: {
    groupId: number;
    groupName: string;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    percent: number;
  }[];
}

export interface RevenueReport {
  from: ISODate;
  to: ISODate;
  groupBy: 'day' | 'month';
  total: number;
  items: { period: string; amount: number }[];
}
