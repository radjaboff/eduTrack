import type {
  Assignment,
  AttendanceStatus,
  Center,
  CenterHoliday,
  CenterSettings,
  Course,
  Enrollment,
  FeatureState,
  Grade,
  Group,
  Lesson,
  Role,
  Submission,
  User,
  UserInfo,
} from '@/api/types';
import type { Material, Payment } from '@/api/types.planned';

// Demo rejimda ishlatiladigan mock foydalanuvchilar (paroli bilan)
export interface MockAccount {
  user: UserInfo;
  password: string;
  blocked?: boolean;
}

// Darsdagi mock davomat yozuvi
export interface MockAttendanceRecord {
  lessonId: number;
  studentId: number;
  status: AttendanceStatus;
  note: string | null;
}

// Qarshi shahridagi namunaviy o'quv markazlar ro'yxati
export const MOCK_CENTERS: Center[] = [
  {
    id: 1,
    name: 'Qarshi IT Academy',
    address: "Qarshi sh., Mustaqillik ko'chasi 42",
    phone: '+998752210000',
    logoUrl: null,
    status: 'ACTIVE',
    createdAt: '2026-12-01T08:00:00Z',
  },
  {
    id: 2,
    name: "Ziyo Ta'lim Markazi",
    address: "Qarshi sh., Islom Karimov ko'chasi 18",
    phone: '+998752241122',
    logoUrl: null,
    status: 'ACTIVE',
    createdAt: '2026-11-20T09:30:00Z',
  },
  {
    id: 3,
    name: 'Cambridge Qarshi',
    address: "Qarshi sh., Nasaf ko'chasi 7",
    phone: '+998752253344',
    logoUrl: null,
    status: 'SUSPENDED',
    createdAt: '2026-11-10T11:15:00Z',
  },
];

// Har bir markaz uchun standart modullar holati
export const DEFAULT_CENTER_FEATURES: FeatureState[] = [
  { feature: 'MATERIALS', enabled: true },
  { feature: 'ASSIGNMENTS', enabled: true },
  { feature: 'GRADES', enabled: true },
  { feature: 'PARENT_PORTAL', enabled: true },
  { feature: 'REPORTS_ADVANCED', enabled: true },
  { feature: 'NOTIFICATIONS', enabled: false },
];

// Markazlar kesimida saqlanadigan modullar xaritasi
export const MOCK_CENTER_FEATURES_BY_ID: Record<number, FeatureState[]> = {
  1: DEFAULT_CENTER_FEATURES.map((item) => ({ ...item })),
  2: [
    { feature: 'MATERIALS', enabled: true },
    { feature: 'ASSIGNMENTS', enabled: true },
    { feature: 'GRADES', enabled: true },
    { feature: 'PARENT_PORTAL', enabled: false },
    { feature: 'REPORTS_ADVANCED', enabled: false },
    { feature: 'NOTIFICATIONS', enabled: false },
  ],
  3: DEFAULT_CENTER_FEATURES.map((item) => ({ ...item, enabled: false })),
};

// Markaz sozlamalari (centerId -> CenterSettings)
export const MOCK_CENTER_SETTINGS_BY_ID: Record<number, CenterSettings> = {
  1: {
    paymentModel: 'MONTHLY',
    teacherSalaryModel: 'PERCENT',
    lessonDurationMinutes: 90,
    currency: 'UZS',
    lateWeight: 0.5,
  },
};

// Markaz bayram va dam olish kunlari (centerId -> CenterHoliday[])
export const MOCK_CENTER_HOLIDAYS_BY_ID: Record<number, CenterHoliday[]> = {
  1: [
    {
      id: 1,
      holidayDate: '2026-12-08',
      name: 'Konstitutsiya kuni',
      createdAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 2,
      holidayDate: '2027-01-01',
      name: 'Yangi yil bayrami',
      createdAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 3,
      holidayDate: '2027-03-08',
      name: 'Xalqaro xotin-qizlar kuni',
      createdAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 4,
      holidayDate: '2027-03-21',
      name: "Navro'z bayrami",
      createdAt: '2026-11-01T08:00:00Z',
    },
  ],
};

// Barcha 5 rol uchun demo login akkauntlari
export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    user: {
      id: 1,
      centerId: null,
      firstName: 'Akmal',
      lastName: 'Rajabov',
      phone: '+998900000000',
      role: 'SUPER_ADMIN',
    },
    password: 'SuperParol123',
  },
  {
    user: {
      id: 2,
      centerId: 1,
      firstName: 'Dilshod',
      lastName: 'Karimov',
      phone: '+998901111111',
      role: 'ADMIN',
    },
    password: 'Admin123!',
  },
  {
    user: {
      id: 3,
      centerId: 1,
      firstName: 'Sardor',
      lastName: 'Tursunov',
      phone: '+998902222222',
      role: 'TEACHER',
    },
    password: 'Teacher123!',
  },
  {
    user: {
      id: 4,
      centerId: 1,
      firstName: 'Valijon',
      lastName: 'Aliyev',
      phone: '+998903333333',
      role: 'STUDENT',
    },
    password: 'Student123!',
  },
  {
    user: {
      id: 5,
      centerId: 1,
      firstName: 'Gulsanam',
      lastName: 'Aliyeva',
      phone: '+998904444444',
      role: 'PARENT',
    },
    password: 'Parent123!',
  },
  {
    user: {
      id: 6,
      centerId: 1,
      firstName: 'Bloklangan',
      lastName: 'Foydalanuvchi',
      phone: '+998909999999',
      role: 'STUDENT',
    },
    password: 'Blocked123!',
    blocked: true,
  },
  {
    user: {
      id: 7,
      centerId: 1,
      firstName: 'Nodira',
      lastName: 'Xolmatova',
      phone: '+998905551122',
      role: 'TEACHER',
    },
    password: 'Teacher123!',
  },
  {
    user: {
      id: 8,
      centerId: 1,
      firstName: 'Zilola',
      lastName: 'Karimova',
      phone: '+998906663344',
      role: 'STUDENT',
    },
    password: 'Student123!',
  },
  {
    user: {
      id: 9,
      centerId: 1,
      firstName: 'Jasur',
      lastName: 'Raximov',
      phone: '+998907775566',
      role: 'STUDENT',
    },
    password: 'Student123!',
  },
  {
    user: {
      id: 10,
      centerId: 1,
      firstName: 'Bahrom',
      lastName: 'Raximov',
      phone: '+998908887788',
      role: 'PARENT',
    },
    password: 'Parent123!',
  },
  {
    user: {
      id: 11,
      centerId: 1,
      firstName: 'Abdulhamid',
      lastName: 'Madaminov',
      phone: '+998947755577',
      role: 'STUDENT',
    },
    password: 'Student123!',
  },
  {
    user: {
      id: 12,
      centerId: 1,
      firstName: 'Bekzod',
      lastName: 'Shokirov',
      phone: '+998970229722',
      role: 'STUDENT',
    },
    password: 'Student123!',
  },
];

// Foydalanuvchilar ro'yxati (UserResponse ko'rinishida)
export const MOCK_USERS: User[] = MOCK_ACCOUNTS.filter((a) => a.user.role !== 'SUPER_ADMIN').map(
  (a, idx) => ({
    id: a.user.id,
    firstName: a.user.firstName,
    lastName: a.user.lastName,
    phone: a.user.phone,
    role: a.user.role,
    status: a.blocked ? 'BLOCKED' : 'ACTIVE',
    avatarUrl: null,
    createdAt: new Date(Date.UTC(2026, 11, 1 + idx, 9, 0, 0)).toISOString(),
  }),
);

// Ota-ona va o'quvchi bog'lanishlari (studentId -> parentId[])
export const MOCK_PARENT_LINKS: Record<number, number[]> = {
  4: [5],
  9: [10],
};

// Kurslar ro'yxati
export const MOCK_COURSES: Course[] = [
  {
    id: 1,
    name: 'Backend Java Spring Boot',
    description: "Java Core, PostgreSQL, Spring Boot va REST API bo'yicha amaliy kurs.",
    price: 850000,
    durationMonths: 6,
    status: 'ACTIVE',
    createdAt: '2026-11-01T08:00:00Z',
  },
  {
    id: 2,
    name: 'Frontend React & TypeScript',
    description: 'HTML/CSS, JavaScript, TypeScript va zamonaviy React ilovalar.',
    price: 750000,
    durationMonths: 5,
    status: 'ACTIVE',
    createdAt: '2026-11-05T08:00:00Z',
  },
  {
    id: 3,
    name: 'IELTS Intensive',
    description: 'Academic Reading, Writing, Listening va Speaking tayyorlov kursi.',
    price: 600000,
    durationMonths: 4,
    status: 'ACTIVE',
    createdAt: '2026-11-10T08:00:00Z',
  },
  {
    id: 4,
    name: 'Kompyuter savodxonligi (Arxiv)',
    description: "Ofis dasturlari bo'yicha boshlang'ich kurs.",
    price: 350000,
    durationMonths: 2,
    status: 'ARCHIVED',
    createdAt: '2026-09-01T08:00:00Z',
  },
];

// Guruhlar ro'yxati
export const MOCK_GROUPS: Group[] = [
  {
    id: 1,
    name: 'Java-101',
    course: { id: 1, name: 'Backend Java Spring Boot' },
    teacher: { id: 3, fullName: 'Sardor Tursunov' },
    startDate: '2026-11-18',
    endDate: '2027-05-30',
    maxStudents: 15,
    lessonsPerModule: 12,
    enrolledCount: 5,
    availableSeats: 10,
    status: 'ACTIVE',
    schedule: [
      { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:30' },
      { dayOfWeek: 'WEDNESDAY', startTime: '09:00', endTime: '10:30' },
      { dayOfWeek: 'FRIDAY', startTime: '09:00', endTime: '10:30' },
    ],
  },
  {
    id: 2,
    name: 'React-202',
    course: { id: 2, name: 'Frontend React & TypeScript' },
    teacher: { id: 3, fullName: 'Sardor Tursunov' },
    startDate: '2026-11-17',
    endDate: '2027-04-30',
    maxStudents: 12,
    lessonsPerModule: 12,
    enrolledCount: 2,
    availableSeats: 10,
    status: 'ACTIVE',
    schedule: [
      { dayOfWeek: 'TUESDAY', startTime: '14:00', endTime: '15:30' },
      { dayOfWeek: 'THURSDAY', startTime: '14:00', endTime: '15:30' },
      { dayOfWeek: 'SATURDAY', startTime: '14:00', endTime: '15:30' },
    ],
  },
  {
    id: 3,
    name: 'IELTS-07',
    course: { id: 3, name: 'IELTS Intensive' },
    teacher: { id: 7, fullName: 'Nodira Xolmatova' },
    startDate: '2026-11-16',
    endDate: '2027-03-15',
    maxStudents: 8,
    lessonsPerModule: 8,
    enrolledCount: 2,
    availableSeats: 6,
    status: 'ACTIVE',
    schedule: [
      { dayOfWeek: 'MONDAY', startTime: '16:00', endTime: '17:30' },
      { dayOfWeek: 'THURSDAY', startTime: '16:00', endTime: '17:30' },
    ],
  },
];

// Yozilishlar ro'yxati
export const MOCK_ENROLLMENTS: Enrollment[] = [
  {
    id: 1,
    groupId: 1,
    student: { id: 4, fullName: 'Valijon Aliyev', phone: '+998903333333' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-18T10:00:00Z',
    leftAt: null,
  },
  {
    id: 2,
    groupId: 1,
    student: { id: 8, fullName: 'Zilola Karimova', phone: '+998906663344' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-18T10:15:00Z',
    leftAt: null,
  },
  {
    id: 6,
    groupId: 1,
    student: { id: 11, fullName: 'Abdulhamid Madaminov', phone: '+998947755577' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-18T10:20:00Z',
    leftAt: null,
  },
  {
    id: 7,
    groupId: 1,
    student: { id: 12, fullName: 'Bekzod Shokirov', phone: '+998970229722' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-18T10:25:00Z',
    leftAt: null,
  },
  {
    id: 8,
    groupId: 1,
    student: { id: 9, fullName: 'Jasur Raximov', phone: '+998907775566' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-18T10:30:00Z',
    leftAt: null,
  },
  {
    id: 3,
    groupId: 2,
    student: { id: 4, fullName: 'Valijon Aliyev', phone: '+998903333333' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-17T11:00:00Z',
    leftAt: null,
  },
  {
    id: 9,
    groupId: 2,
    student: { id: 11, fullName: 'Abdulhamid Madaminov', phone: '+998947755577' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-17T11:10:00Z',
    leftAt: null,
  },
  {
    id: 4,
    groupId: 3,
    student: { id: 8, fullName: 'Zilola Karimova', phone: '+998906663344' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-16T09:00:00Z',
    leftAt: null,
  },
  {
    id: 5,
    groupId: 3,
    student: { id: 9, fullName: 'Jasur Raximov', phone: '+998907775566' },
    status: 'ACTIVE',
    enrolledAt: '2026-11-16T09:20:00Z',
    leftAt: null,
  },
];

// Darslar ro'yxati (Java-101 1-modul 12 dars, React-202 1-modul 12 dars, IELTS-07 1-modul 8 dars)
export const MOCK_LESSONS: Lesson[] = [
  // Java-101 (Du/Ch/Ju) — 1-modul (12 ta dars, 10-dars bugun 2026-12-09)
  { id: 1, groupId: 1, lessonDate: '2026-11-18', topic: 'Java Core va OOP asoslari', moduleNumber: 1, lessonOrder: 1, status: 'COMPLETED', createdAt: '2026-11-18T08:00:00Z' },
  { id: 2, groupId: 1, lessonDate: '2026-11-20', topic: 'Collections va Generics', moduleNumber: 1, lessonOrder: 2, status: 'COMPLETED', createdAt: '2026-11-20T08:00:00Z' },
  { id: 3, groupId: 1, lessonDate: '2026-11-23', topic: 'Stream API va Lambda', moduleNumber: 1, lessonOrder: 3, status: 'COMPLETED', createdAt: '2026-11-23T08:00:00Z' },
  { id: 4, groupId: 1, lessonDate: '2026-11-25', topic: 'PostgreSQL va SQL joinlar', moduleNumber: 1, lessonOrder: 4, status: 'COMPLETED', createdAt: '2026-11-25T08:00:00Z' },
  { id: 5, groupId: 1, lessonDate: '2026-11-27', topic: 'Spring IoC va DI', moduleNumber: 1, lessonOrder: 5, status: 'COMPLETED', createdAt: '2026-11-27T08:00:00Z' },
  { id: 6, groupId: 1, lessonDate: '2026-11-30', topic: 'Spring Web MVC va REST', moduleNumber: 1, lessonOrder: 6, status: 'COMPLETED', createdAt: '2026-11-30T08:00:00Z' },
  { id: 7, groupId: 1, lessonDate: '2026-12-02', topic: 'Validation va Exception Handling', moduleNumber: 1, lessonOrder: 7, status: 'COMPLETED', createdAt: '2026-12-02T08:00:00Z' },
  { id: 8, groupId: 1, lessonDate: '2026-12-04', topic: 'JPA Entity va Relationships', moduleNumber: 1, lessonOrder: 8, status: 'COMPLETED', createdAt: '2026-12-04T08:00:00Z' },
  { id: 9, groupId: 1, lessonDate: '2026-12-07', topic: 'Flyway migratsiyalari', moduleNumber: 1, lessonOrder: 9, status: 'COMPLETED', createdAt: '2026-12-07T08:00:00Z' },
  { id: 10, groupId: 1, lessonDate: '2026-12-09', topic: 'AMALIYOT: REST Controller', moduleNumber: 1, lessonOrder: 10, status: 'SCHEDULED', createdAt: '2026-12-09T08:00:00Z' },
  { id: 11, groupId: 1, lessonDate: '2026-12-11', topic: 'Spring Security va JWT', moduleNumber: 1, lessonOrder: 11, status: 'SCHEDULED', createdAt: '2026-12-09T08:00:00Z' },
  { id: 12, groupId: 1, lessonDate: '2026-12-14', topic: 'Modul yakuniy loyiha himoyasi', moduleNumber: 1, lessonOrder: 12, status: 'SCHEDULED', createdAt: '2026-12-09T08:00:00Z' },

  // React-202 (Se/Pa/Sh) — 1-modul (2026-12-08 Konstitutsiya kuni avtomatik tashlab o'tilgan!)
  { id: 13, groupId: 2, lessonDate: '2026-11-17', topic: 'TypeScript asoslari', moduleNumber: 1, lessonOrder: 1, status: 'COMPLETED', createdAt: '2026-11-17T08:00:00Z' },
  { id: 14, groupId: 2, lessonDate: '2026-11-19', topic: 'React JSX va komponentlar', moduleNumber: 1, lessonOrder: 2, status: 'COMPLETED', createdAt: '2026-11-19T08:00:00Z' },
  { id: 15, groupId: 2, lessonDate: '2026-11-21', topic: 'useState va useEffect', moduleNumber: 1, lessonOrder: 3, status: 'COMPLETED', createdAt: '2026-11-21T08:00:00Z' },
  { id: 16, groupId: 2, lessonDate: '2026-11-24', topic: 'React Router v6', moduleNumber: 1, lessonOrder: 4, status: 'COMPLETED', createdAt: '2026-11-24T08:00:00Z' },
  { id: 17, groupId: 2, lessonDate: '2026-11-26', topic: 'TanStack Query bilan ishlash', moduleNumber: 1, lessonOrder: 5, status: 'COMPLETED', createdAt: '2026-11-26T08:00:00Z' },
  { id: 18, groupId: 2, lessonDate: '2026-11-28', topic: 'React Hook Form + Zod', moduleNumber: 1, lessonOrder: 6, status: 'COMPLETED', createdAt: '2026-11-28T08:00:00Z' },
  { id: 19, groupId: 2, lessonDate: '2026-12-01', topic: 'Tailwind CSS layoutlar', moduleNumber: 1, lessonOrder: 7, status: 'COMPLETED', createdAt: '2026-12-01T08:00:00Z' },
  { id: 20, groupId: 2, lessonDate: '2026-12-03', topic: 'Custom hooklar va performans', moduleNumber: 1, lessonOrder: 8, status: 'COMPLETED', createdAt: '2026-12-03T08:00:00Z' },
  { id: 21, groupId: 2, lessonDate: '2026-12-05', topic: 'AMALIYOT: Dashboard UI', moduleNumber: 1, lessonOrder: 9, status: 'COMPLETED', createdAt: '2026-12-05T08:00:00Z' },
  { id: 22, groupId: 2, lessonDate: '2026-12-10', topic: 'MSW va API integratsiya', moduleNumber: 1, lessonOrder: 10, status: 'SCHEDULED', createdAt: '2026-12-05T08:00:00Z' },
  { id: 23, groupId: 2, lessonDate: '2026-12-12', topic: 'Vitest va testlash', moduleNumber: 1, lessonOrder: 11, status: 'SCHEDULED', createdAt: '2026-12-05T08:00:00Z' },
  { id: 24, groupId: 2, lessonDate: '2026-12-15', topic: 'Modul yakuniy taqdimot', moduleNumber: 1, lessonOrder: 12, status: 'SCHEDULED', createdAt: '2026-12-05T08:00:00Z' },

  // IELTS-07 (Du/Pa) — 8 darsli modul
  { id: 25, groupId: 3, lessonDate: '2026-11-16', topic: 'Reading: True/False/Not Given', moduleNumber: 1, lessonOrder: 1, status: 'COMPLETED', createdAt: '2026-11-16T08:00:00Z' },
  { id: 26, groupId: 3, lessonDate: '2026-11-19', topic: 'Listening Section 1 & 2', moduleNumber: 1, lessonOrder: 2, status: 'COMPLETED', createdAt: '2026-11-19T08:00:00Z' },
  { id: 27, groupId: 3, lessonDate: '2026-11-23', topic: 'Writing Task 1: Charts', moduleNumber: 1, lessonOrder: 3, status: 'COMPLETED', createdAt: '2026-11-23T08:00:00Z' },
  { id: 28, groupId: 3, lessonDate: '2026-11-26', topic: 'Speaking Part 1 & 2', moduleNumber: 1, lessonOrder: 4, status: 'COMPLETED', createdAt: '2026-11-26T08:00:00Z' },
  { id: 29, groupId: 3, lessonDate: '2026-11-30', topic: 'Writing Task 2: Opinion Essay', moduleNumber: 1, lessonOrder: 5, status: 'COMPLETED', createdAt: '2026-11-30T08:00:00Z' },
  { id: 30, groupId: 3, lessonDate: '2026-12-03', topic: 'Reading: Matching Headings', moduleNumber: 1, lessonOrder: 6, status: 'COMPLETED', createdAt: '2026-12-03T08:00:00Z' },
  { id: 31, groupId: 3, lessonDate: '2026-12-07', topic: 'Mock Speaking Test', moduleNumber: 1, lessonOrder: 7, status: 'COMPLETED', createdAt: '2026-12-07T08:00:00Z' },
  { id: 32, groupId: 3, lessonDate: '2026-12-10', topic: 'Full Mock Exam Review', moduleNumber: 1, lessonOrder: 8, status: 'SCHEDULED', createdAt: '2026-12-07T08:00:00Z' },
];

// Davomat yozuvlari
export const MOCK_ATTENDANCE: MockAttendanceRecord[] = [
  // Java-101 1..9-darslar davomati
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((lessonId) => [
    {
      lessonId,
      studentId: 11,
      status: (lessonId === 7 ? 'LATE' : 'PRESENT') as AttendanceStatus,
      note: lessonId === 7 ? '5 daqiqa kechikdi' : null,
    },
    {
      lessonId,
      studentId: 12,
      status: (lessonId === 5 ? 'ABSENT' : 'PRESENT') as AttendanceStatus,
      note: lessonId === 5 ? 'Sababli (shifokor)' : null,
    },
    {
      lessonId,
      studentId: 4,
      status: (lessonId === 4 || lessonId === 8 ? 'ABSENT' : lessonId === 6 ? 'LATE' : 'PRESENT') as AttendanceStatus,
      note: lessonId === 6 ? '10 daqiqa kechikdi' : null,
    },
    {
      lessonId,
      studentId: 8,
      status: (lessonId === 3 || lessonId === 7 || lessonId === 8 ? 'ABSENT' : 'PRESENT') as AttendanceStatus,
      note: lessonId === 8 ? 'Oilaviy sabab' : null,
    },
    {
      lessonId,
      studentId: 9,
      status: (lessonId % 3 === 0 ? 'ABSENT' : lessonId === 5 ? 'LATE' : 'PRESENT') as AttendanceStatus,
      note: lessonId === 6 ? 'Ogohlantirgan' : null,
    },
  ]),
  // React-202 va IELTS-07 namunalari
  { lessonId: 13, studentId: 4, status: 'PRESENT', note: null },
  { lessonId: 14, studentId: 4, status: 'ABSENT', note: 'Sababli' },
  { lessonId: 15, studentId: 4, status: 'PRESENT', note: null },
  { lessonId: 13, studentId: 11, status: 'PRESENT', note: null },
  { lessonId: 25, studentId: 8, status: 'PRESENT', note: null },
  { lessonId: 25, studentId: 9, status: 'LATE', note: '15 daqiqa kechikdi' },
];

// Vazifalar ro'yxati
export const MOCK_ASSIGNMENTS: Assignment[] = [
  {
    id: 1,
    groupId: 1,
    title: 'REST Controller amaliyoti',
    description: 'Course CRUD endpointlarini Swagger annotatsiyalari bilan yozib keling.',
    deadline: '2026-12-15T18:00:00Z',
    deadlinePassed: false,
    maxScore: 100,
    weight: 1,
    createdAt: '2026-12-07T12:00:00Z',
  },
  {
    id: 2,
    groupId: 2,
    title: 'Login formasi (React Hook Form + Zod)',
    description: 'Telefon maskasi va validatsiya bilan login oynasini yarating.',
    deadline: '2026-12-14T18:00:00Z',
    deadlinePassed: false,
    maxScore: 50,
    weight: 1,
    createdAt: '2026-12-08T12:00:00Z',
  },
  {
    id: 3,
    groupId: 1,
    title: 'Java OOP asoslari',
    description: 'Merosxo‘rlik va polimorfizm bo‘yicha 5 ta misol tayyorlang.',
    deadline: '2026-12-05T18:00:00Z',
    deadlinePassed: true,
    maxScore: 100,
    weight: 1,
    createdAt: '2026-12-01T12:00:00Z',
  },
];

// Topshirishlar ro'yxati
export const MOCK_SUBMISSIONS: Submission[] = [
  {
    id: 1,
    assignmentId: 1,
    student: { id: 4, fullName: 'Valijon Aliyev' },
    textAnswer: 'GitHub repoga push qildim: CourseController va CourseService tayyor.',
    hasFile: false,
    fileName: null,
    fileSize: null,
    late: false,
    graded: true,
    submittedAt: '2026-12-08T16:30:00Z',
    score: 92,
    maxScore: 100,
    gradeComment: 'Juda yaxshi, kod toza yozilgan.',
  },
  {
    id: 2,
    assignmentId: 1,
    student: { id: 8, fullName: 'Zilola Karimova' },
    textAnswer: 'Arxiv fayl ichida barcha endpointlar va testlar bor.',
    hasFile: true,
    fileName: 'course-controller-zilola.zip',
    fileSize: 245760,
    late: false,
    graded: false,
    submittedAt: '2026-12-09T09:15:00Z',
    score: null,
    maxScore: 100,
    gradeComment: null,
  },
];

// Baholar ro'yxati
export const MOCK_GRADES: Grade[] = [
  {
    id: 1,
    kind: 'ASSIGNMENT',
    title: 'REST Controller amaliyoti',
    groupId: 1,
    groupName: 'Java-101',
    studentId: 4,
    studentName: 'Valijon Aliyev',
    score: 92,
    maxScore: 100,
    percent: 92,
    weight: 1,
    comment: 'Juda yaxshi, kod toza yozilgan.',
    gradedAt: '2026-12-08T18:00:00Z',
  },
  {
    id: 2,
    kind: 'EXAM',
    title: 'Java Core oraliq nazorat',
    groupId: 1,
    groupName: 'Java-101',
    studentId: 4,
    studentName: 'Valijon Aliyev',
    score: 85,
    maxScore: 100,
    percent: 85,
    weight: 2,
    comment: 'OOP va Collections yaxshi.',
    gradedAt: '2026-12-06T14:00:00Z',
  },
];

// Dars materiallari ro'yxati
export const MOCK_MATERIALS: Material[] = [
  {
    id: 1,
    groupId: 1,
    title: '1-dars: Spring Boot kirish taqdimoti',
    description: 'IoC, DI va Spring Boot loyiha tuzilmasi slaydlari.',
    fileName: 'spring-boot-intro.pptx',
    fileSize: 1_840_000,
    uploadedBy: { id: 3, fullName: 'Sardor Tursunov' },
    createdAt: '2026-12-07T09:00:00Z',
  },
  {
    id: 2,
    groupId: 1,
    title: 'PostgreSQL va Flyway cheat-sheet',
    description: 'Asosiy SQL buyruqlari va migratsiya namunalari.',
    fileName: 'postgresql-flyway.pdf',
    fileSize: 520_400,
    uploadedBy: { id: 3, fullName: 'Sardor Tursunov' },
    createdAt: '2026-12-08T10:30:00Z',
  },
  {
    id: 3,
    groupId: 2,
    title: 'React TypeScript shablon',
    description: 'Strict TypeScript va Tailwind boshlang‘ich kod.',
    fileName: 'react-ts-starter.zip',
    fileSize: 940_000,
    uploadedBy: { id: 3, fullName: 'Sardor Tursunov' },
    createdAt: '2026-12-08T14:00:00Z',
  },
];

// To'lovlar ro'yxati
export const MOCK_PAYMENTS: Payment[] = [
  {
    id: 1,
    student: { id: 4, fullName: 'Valijon Aliyev' },
    group: { id: 1, name: 'Java-101' },
    amount: 500000,
    method: 'CARD',
    paidAt: '2026-12-02T11:30:00Z',
    note: 'Dekabr oyi uchun qisman to‘lov',
    createdAt: '2026-12-02T11:30:00Z',
  },
  {
    id: 2,
    student: { id: 8, fullName: 'Zilola Karimova' },
    group: { id: 1, name: 'Java-101' },
    amount: 850000,
    method: 'CASH',
    paidAt: '2026-12-01T15:00:00Z',
    note: 'To‘liq oylik to‘lov',
    createdAt: '2026-12-01T15:00:00Z',
  },
  {
    id: 3,
    student: { id: 9, fullName: 'Jasur Raximov' },
    group: { id: 3, name: 'IELTS-07' },
    amount: 600000,
    method: 'TRANSFER',
    paidAt: '2026-11-28T13:20:00Z',
    note: 'Bank orqali o‘tkazma',
    createdAt: '2026-11-28T13:20:00Z',
  },
];

// Rol bo'yicha qisqa tartib ro'yxati
export const MOCK_ROLE_ORDER: Role[] = ['SUPER_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'PARENT'];
