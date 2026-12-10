import type {
  AttendanceStatus,
  CenterStatus,
  CourseStatus,
  DayOfWeek,
  EnrollmentStatus,
  Feature,
  GradeKind,
  GroupStatus,
  PaymentMethod,
  PaymentModel,
  Role,
  TeacherSalaryModel,
  UserStatus,
} from '@/api/types';

// Rollarning o'zbekcha nomlari (TZ 3.8)
export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Platforma egasi',
  ADMIN: 'Administrator',
  TEACHER: "O'qituvchi",
  STUDENT: "O'quvchi",
  PARENT: 'Ota-ona',
};

// Foydalanuvchi holati matnlari
export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Faol',
  BLOCKED: 'Bloklangan',
};

// Markaz holati matnlari
export const CENTER_STATUS_LABELS: Record<CenterStatus, string> = {
  ACTIVE: 'Faol',
  SUSPENDED: "To'xtatilgan",
};

// Kurs holati matnlari
export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  ACTIVE: 'Faol',
  ARCHIVED: 'Arxivda',
};

// Guruh holati matnlari
export const GROUP_STATUS_LABELS: Record<GroupStatus, string> = {
  ACTIVE: 'Faol',
  FINISHED: 'Tugagan',
};

// Yozilish holati matnlari
export const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  ACTIVE: "O'qiyapti",
  LEFT: 'Chiqqan',
};

// Hafta kunlari (to'liq va qisqa ko'rinish)
export const DAY_OF_WEEK_LABELS: Record<DayOfWeek, { full: string; short: string }> = {
  MONDAY: { full: 'Dushanba', short: 'Du' },
  TUESDAY: { full: 'Seshanba', short: 'Se' },
  WEDNESDAY: { full: 'Chorshanba', short: 'Ch' },
  THURSDAY: { full: 'Payshanba', short: 'Pa' },
  FRIDAY: { full: 'Juma', short: 'Ju' },
  SATURDAY: { full: 'Shanba', short: 'Sh' },
  SUNDAY: { full: 'Yakshanba', short: 'Ya' },
};

// Davomat holati matnlari
export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'Bor',
  LATE: 'Kech qoldi',
  ABSENT: "Yo'q",
};

// Baho turi matnlari
export const GRADE_KIND_LABELS: Record<GradeKind, string> = {
  ASSIGNMENT: 'Vazifa',
  EXAM: 'Imtihon',
};

// To'lov turi modellari
export const PAYMENT_MODEL_LABELS: Record<PaymentModel, string> = {
  MONTHLY: 'Oylik',
  PER_LESSON: 'Darsbay',
  PER_COURSE: 'Kurs uchun bir martalik',
};

// O'qituvchi oyligi modellari
export const TEACHER_SALARY_MODEL_LABELS: Record<TeacherSalaryModel, string> = {
  PERCENT: 'Foiz',
  FIXED: "Qat'iy summa",
};

// To'lov usullari
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: 'Naqd',
  CARD: 'Karta',
  TRANSFER: "O'tkazma",
};

// Markaz modullari (feature flag) nomlari va tavsiflari
export const FEATURE_LABELS: Record<Feature, { label: string; description: string }> = {
  MATERIALS: {
    label: 'Dars materiallari',
    description: "O'qituvchilar guruhga fayl va o'quv materiallari yuklashi",
  },
  ASSIGNMENTS: {
    label: 'Vazifalar',
    description: "Uy vazifalari berish va o'quvchi javoblarini qabul qilish",
  },
  GRADES: {
    label: 'Baholar',
    description: "Vazifa va imtihon ballarini yuritish, o'rtacha baho hisobi",
  },
  PARENT_PORTAL: {
    label: 'Ota-ona kabineti',
    description: 'Ota-onalar farzandi davomati, bahosi va qarzdorligini kuzatishi',
  },
  REPORTS_ADVANCED: {
    label: 'Kengaytirilgan hisobotlar',
    description: 'Davomat va tushum bo‘yicha grafik hisobotlar',
  },
  NOTIFICATIONS: {
    label: 'Bildirishnomalar',
    description: 'Keyingi bosqichda Telegram va SMS xabarnomalar',
  },
};
