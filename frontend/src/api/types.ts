// TZ 13.1 va 13.2 bo'yicha tayyor backend API tiplari (Swagger tayyor bo'lgach openapi-typescript bilan ham yangilanadi)

export type ISODate = string; // 2027-03-01
export type ISOTime = string; // 09:00 yoki 09:00:00
export type ISOInstant = string; // 2027-03-01T10:00:00Z

// Backend muvaffaqiyatli javob konverti
export interface ApiResponse<T> {
  success: true;
  message: string;
  data: T;
  timestamp: ISOInstant;
}

// Sahifalangan ro'yxat javobi
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// Maydon darajasidagi validatsiya xatosi
export interface FieldError {
  field: string;
  message: string;
}

// Backend xato javobi konverti
export interface ApiError {
  success: false;
  code: ErrorCode;
  message: string;
  errors?: FieldError[];
  timestamp: ISOInstant;
  path: string;
}

// Tizimdagi barcha xato kodlari
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'TOKEN_EXPIRED'
  | 'ACCESS_DENIED'
  | 'FEATURE_DISABLED'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'CONFLICT'
  | 'GROUP_CAPACITY_EXCEEDED'
  | 'ALREADY_ENROLLED'
  | 'DEADLINE_PASSED'
  | 'FILE_TOO_LARGE'
  | 'INTERNAL_ERROR';

// Tizim rollari
export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type CenterStatus = 'ACTIVE' | 'SUSPENDED';
export type CourseStatus = 'ACTIVE' | 'ARCHIVED';
export type GroupStatus = 'ACTIVE' | 'FINISHED';
export type EnrollmentStatus = 'ACTIVE' | 'LEFT';
export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type LessonStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type RescheduleMode = 'SHIFT' | 'MOVE_DATE' | 'CANCEL';
export type GradeKind = 'ASSIGNMENT' | 'EXAM';
export type PaymentModel = 'MONTHLY' | 'PER_LESSON' | 'PER_COURSE';
export type TeacherSalaryModel = 'PERCENT' | 'FIXED';
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';
export type Feature =
  | 'MATERIALS'
  | 'ASSIGNMENTS'
  | 'GRADES'
  | 'PARENT_PORTAL'
  | 'REPORTS_ADVANCED'
  | 'NOTIFICATIONS';

// Autentifikatsiya tiplari
export interface UserInfo {
  id: number;
  centerId: number | null;
  firstName: string;
  lastName: string;
  phone: string;
  role: Role;
}

export interface LoginRequest {
  phone: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
  user: UserInfo;
}

// Markaz va sozlama tiplari
export interface Center {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  logoUrl: string | null;
  status: CenterStatus;
  createdAt: ISOInstant;
}

export interface CreateCenterRequest {
  name: string;
  address?: string;
  phone?: string;
  adminFirstName: string;
  adminLastName: string;
  adminPhone: string;
  adminPassword: string;
}

export interface UpdateCenterRequest {
  name: string;
  address?: string;
  phone?: string;
}

export interface FeatureState {
  feature: Feature;
  enabled: boolean;
}

export interface UpdateFeaturesRequest {
  features: Partial<Record<Feature, boolean>>;
}

export interface CenterSettings {
  paymentModel: PaymentModel;
  teacherSalaryModel: TeacherSalaryModel;
  lessonDurationMinutes: number;
  currency: string;
  lateWeight: number;
}

export interface CenterHoliday {
  id: number;
  holidayDate: ISODate;
  name: string;
  createdAt: ISOInstant;
}

export interface CreateHolidayRequest {
  holidayDate: ISODate;
  name: string;
}

// Foydalanuvchi tiplari
export interface User {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  role: Role;
  status: UserStatus;
  avatarUrl: string | null;
  createdAt: ISOInstant;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
  role: 'TEACHER' | 'STUDENT' | 'PARENT';
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  phone: string;
}

// Kurs tiplari
export interface Course {
  id: number;
  name: string;
  description: string | null;
  price: number;
  durationMonths: number;
  status: CourseStatus;
  createdAt: ISOInstant;
}

export interface CourseRequest {
  name: string;
  description?: string;
  price: number;
  durationMonths: number;
}

// Guruh va jadval tiplari
export interface ScheduleSlot {
  dayOfWeek: DayOfWeek;
  startTime: ISOTime;
  endTime: ISOTime;
}

export interface Group {
  id: number;
  name: string;
  course: { id: number; name: string };
  teacher: { id: number; fullName: string };
  startDate: ISODate;
  endDate: ISODate | null;
  maxStudents: number;
  lessonsPerModule: number;
  enrolledCount: number;
  availableSeats: number;
  status: GroupStatus;
  schedule: ScheduleSlot[];
}

export interface CreateGroupRequest {
  courseId: number;
  teacherId: number;
  name: string;
  startDate: ISODate;
  endDate?: ISODate;
  maxStudents: number;
  lessonsPerModule?: number;
  schedule: ScheduleSlot[];
}

export interface UpdateGroupRequest {
  teacherId: number;
  name: string;
  startDate: ISODate;
  endDate?: ISODate;
  maxStudents: number;
  lessonsPerModule?: number;
  status: GroupStatus;
  schedule: ScheduleSlot[];
}

// Yozilish tiplari
export interface Enrollment {
  id: number;
  groupId: number;
  student: { id: number; fullName: string; phone: string };
  status: EnrollmentStatus;
  enrolledAt: ISOInstant;
  leftAt: ISOInstant | null;
}

// Dars tiplari
export interface Lesson {
  id: number;
  groupId: number;
  lessonDate: ISODate;
  topic: string | null;
  moduleNumber: number;
  lessonOrder: number | null;
  status: LessonStatus;
  createdAt: ISOInstant;
}

export interface CreateLessonRequest {
  lessonDate: ISODate;
  topic?: string;
}

export interface GenerateLessonsRequest {
  from: ISODate;
  to: ISODate;
}

export interface GenerateModuleRequest {
  moduleNumber?: number;
  startDate?: ISODate;
  lessonsCount?: number;
}

export interface RescheduleLessonRequest {
  mode: RescheduleMode;
  newDate?: ISODate;
  reason?: string;
}

export interface UpdateLessonRequest {
  topic?: string;
}

// Davomat tiplari
export interface AttendanceMark {
  studentId: number;
  status: AttendanceStatus;
  note?: string;
}

export interface MarkAttendanceRequest {
  records: AttendanceMark[];
}

export interface LessonAttendanceItem {
  studentId: number;
  fullName: string;
  status: AttendanceStatus | null;
  note: string | null;
}

// Matrix davomat jadvali tiplari
export interface MatrixLessonItem {
  id: number;
  moduleNumber: number;
  lessonOrder: number;
  lessonDate: ISODate;
  topic: string | null;
  status: LessonStatus;
  startTime: ISOTime | null;
  endTime: ISOTime | null;
}

export interface MatrixCellItem {
  status: AttendanceStatus;
  note: string | null;
}

export interface MatrixStudentRow {
  studentId: number;
  fullName: string;
  phone: string;
  attendancePercent: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  records: Record<string, MatrixCellItem>;
}

export interface AttendanceMatrixResponse {
  groupId: number;
  groupName: string;
  courseName: string;
  teacherName: string;
  lessonsPerModule: number;
  availableModules: number[];
  currentModuleNumber: number;
  overallAttendancePercent: number;
  lessons: MatrixLessonItem[];
  students: MatrixStudentRow[];
}

export interface StudentAttendance {
  student: { id: number; fullName: string };
  presentCount: number;
  lateCount: number;
  absentCount: number;
  markedLessons: number;
  percent: number;
  lateWeight: number;
  records: {
    lessonId: number;
    lessonDate: ISODate;
    groupId: number;
    groupName: string;
    status: AttendanceStatus;
    note: string | null;
  }[];
}

// Vazifa va topshirish tiplari
export interface Assignment {
  id: number;
  groupId: number;
  title: string;
  description: string | null;
  deadline: ISOInstant;
  deadlinePassed: boolean;
  maxScore: number;
  weight: number;
  createdAt: ISOInstant;
}

export interface CreateAssignmentRequest {
  title: string;
  description?: string;
  deadline: ISOInstant;
  maxScore: number;
  weight?: number;
}

export interface Submission {
  id: number;
  assignmentId: number;
  student: { id: number; fullName: string };
  textAnswer: string | null;
  hasFile: boolean;
  fileName: string | null;
  fileSize: number | null;
  late: boolean;
  graded: boolean;
  submittedAt: ISOInstant;
  score?: number | null;
  maxScore?: number;
  gradeComment?: string | null;
}

// Baholar tiplari
export interface GradeRequest {
  score: number;
  comment?: string;
}

export interface Grade {
  id: number;
  kind: GradeKind;
  title: string;
  groupId: number;
  groupName: string;
  studentId: number;
  studentName: string;
  score: number;
  maxScore: number;
  percent: number;
  weight: number;
  comment: string | null;
  gradedAt: ISOInstant;
}

export interface ExamGradesRequest {
  title: string;
  maxScore: number;
  weight?: number;
  records: { studentId: number; score: number; comment?: string }[];
}

export interface StudentGrades {
  student: { id: number; fullName: string };
  averagePercent: number;
  gradesCount: number;
  grades: Grade[];
}
