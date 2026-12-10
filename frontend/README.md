# EduTrack Frontend (`edutrack-web`)

Qarshi shahridagi o'quv markazlar uchun **EduTrack** ko'p markazli (multi-tenant) CRM/LMS platformasining mobile-first responsive web ilovasi.

## Texnologiyalar
- **Asos:** React 18, TypeScript (`strict`), Vite (port `5173`)
- **Routing va Holat:** React Router 6, TanStack Query v5
- **Formalar va Validatsiya:** React Hook Form + Zod (mijoz va server `errors[]` maydon bog'lash)
- **HTTP va Auth:** Axios (xotirada `accessToken`, `localStorage` da `edutrack.refresh`, bir vaqtda kelgan `401 TOKEN_EXPIRED` larni bitta refresh navbatida yangilash)
- **UI va Grafiklar:** Tailwind CSS, Radix UI (`Dialog`, `DropdownMenu`, `Switch`), `lucide-react`, Recharts, `sonner`
- **Mock va Testlar:** MSW (Mock Service Worker), Vitest + Testing Library
- **Sifat:** ESLint + Prettier

---

## Ishga tushirish

```bash
cd c:\eduTrack\edutrack-web
npm install
npm run dev
```

Ilova `http://localhost:5173` da ishga tushadi (Spring Boot backend CORS `5173` va `3000` portlariga ruxsat beradi).

## `.env` sozlamalari

`.env.example` dan nusxa olib `.env` yarating:

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_USE_MOCKS=true
```

- **Mock rejim (`VITE_USE_MOCKS=true`):** Backend ishga tushirilmagan yoki `⏳` endpointlar hali yozilayotgan paytda barcha 73 ta endpoint MSW mock handler'lari orqali ishlaydi.
- **Real backend rejimi (`VITE_USE_MOCKS=false`):** Spring Boot (`http://localhost:8080`) ishga tushirilgach, `.env` da `false` qilinadi va frontend kodini o'zgartirmasdan real REST API bilan ishlaydi.

## OpenAPI tiplarini yangilash

Backend (`http://localhost:8080`) ishlab turganda Swagger shartnomasidan tiplarni generatsiya qilish uchun:

```bash
npm run gen:api
```

> Hozircha ✅ tayyor API tiplari backend DTO'lari va TZ 13.1–13.2 asosida [src/api/types.ts](src/api/types.ts) da, rejalashtirilgan (`⏳`) tiplar esa TZ 13.3 asosida [src/api/types.planned.ts](src/api/types.planned.ts) da yozilgan.

## Tekshiruv buyruqlari

```bash
npm run lint    # ESLint tekshiruvi
npm test        # Vitest birlik testlari
npm run build   # tsc --noEmit + vite build
```

---

## Papka tuzilmasi

```text
src/
├─ app/           # router, providers, AppShell (sidebar, topbar, bottom nav), navigation, RouteGuards
├─ api/           # client (refresh navbati), tokenStore, errors, types, types.planned, *.api.ts
├─ components/
│  ├─ ui/         # Button, Input, PasswordInput, PhoneInput, Select, Switch, Badge, Avatar, Card, ProgressBar, Skeleton
│  └─ shared/     # DataTable, PageHeader, Modal, Drawer, ConfirmDialog, Combobox, Tabs, ScheduleEditor, AttendanceToggle, FileDropzone, StatCard, ErrorBoundary, StateBlocks
├─ features/      # auth, centers, users, courses, groups, materials, payments, reports, student
├─ lib/           # format (sana, Toshkent vaqti, pul, foiz, telefon), enums, download, useDebouncedValue, useUnsavedChangesWarning
├─ mocks/         # data, handlers (✅), plannedHandlers (⏳), browser
├─ pages/         # Login, Profile, 403, 404 hamda super/, admin/, teacher/, student/, parent/ sahifalari
└─ test/          # Vitest testlari (authRefresh, format, scheduleEditor, attendanceToggle, errors, routeGuards)
```

---

## Demo hisoblar (`VITE_USE_MOCKS=true`)

Login sahifasida tezkor to'ldirish tugmalari ham mavjud:

| Rol | Telefon | Parol | Bosh sahifa |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | `+998900000000` | `SuperParol123` | `/super/centers` |
| `ADMIN` | `+998901111111` | `Admin123!` | `/admin/dashboard` |
| `TEACHER` | `+998902222222` | `Teacher123!` | `/teacher/dashboard` |
| `STUDENT` | `+998903333333` | `Student123!` | `/student/dashboard` |
| `PARENT` | `+998904444444` | `Parent123!` | `/parent/dashboard` |
| Bloklangan (`403`) | `+998909999999` | `Blocked123!` | — |

---

## Himoya (5–7 daqiqalik Demo ssenariy)

1. **`SUPER_ADMIN`:** `/super/centers` da yangi o'quv markaz va admin yaratish, markaz sahifasida modullarni (`Switch`) boshqarish.
2. **`ADMIN`:** Kurs yaratish (`/admin/courses`), O'qituvchi va O'quvchi yaratish, Guruh ochish (`/admin/groups`, `ScheduleEditor` bilan), O'quvchini guruhga yozish (sig'im to'lgan `IELTS-07` guruhida `409 GROUP_CAPACITY_EXCEEDED` cheklovini ko'rsatish), Darslarni jadvaldan avtomatik yaratish (`/admin/groups/:id`).
3. **`TEACHER`:** `/teacher/dashboard` da bugungi dars davomatini belgilash (`Bor / Kech / Yo'q`), guruhda vazifa berish, topshirishlar ro'yxatidan fayl yuklab olish va baholash, hamda `Imtihon baholari`ni ommaviy kiritish.
4. **`STUDENT`:** `/student/assignments` dan vazifa topshirish (matn/fayl, `FileDropzone`), `/student/attendance` da davomat foizini, `/student/grades` da o'rtacha bahoni va `/student/payments` da balansni ko'rish.
5. **`PARENT`:** `/parent/dashboard` va `/parent/children/:studentId` da farzandi natijalarini faqat o'qish rejimida ko'rish.
6. **`ADMIN` (Moliya va Dashboard):** `/admin/debtors` da qarzdorni ko'rib to'lov qabul qilish, `/admin/payments` da to'lovlar tarixi va `/admin/dashboard` / `/admin/reports` da grafik natijalarni ko'rsatish.

---

## TZ bo'yicha qabul qilingan soddalashtirilgan yechimlar
1. **Dars davomat sahifasi sarlavhasi (`T-04`):** Backendda alohida `GET /lessons/{id}` endpointi yo'qligi sababli, guruh nomi va dars sanasi `T-03` yoki `T-01` dan router `state` orqali uzatiladi; sahifa to'g'ridan-to'g'ri yangilansa `Dars #{id} davomati` ko'rsatiladi.
2. **Feature flag'lar yuklanmaganda:** `GET /centers/current/features` hali backendda bo'lmasa yoki xato qaytarsa, menyular yashirilmaydi (`hasFeature` standart `true`), lekin backend `403 FEATURE_DISABLED` qaytarganda sahifada tegishli qulf holati ko'rsatiladi.
3. **Swagger tiplari (`F0–F6`):** Backend hali to'liq ishga tushmagani sababli `openapi-typescript` o'rniga TZ 13.1–13.3 va Java DTO'lariga mos tiplar yozilgan; backend ishga tushgach `npm run gen:api` orqali sinxronlanadi.
