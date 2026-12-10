import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { listCoursesApi } from '@/api/courses.api';
import { handleFormApiError } from '@/api/errors';
import { createGroupApi } from '@/api/groups.api';
import type { ScheduleSlot } from '@/api/types';
import { listUsersApi } from '@/api/users.api';
import { Drawer } from '@/components/shared/Drawer';
import { ScheduleEditor } from '@/components/shared/ScheduleEditor';
import { validateScheduleSlots } from '@/components/shared/scheduleValidation';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

// Yangi guruh yaratish formasi validatsiyasi
const createGroupSchema = z.object({
  courseId: z.coerce.number().min(1, 'Kurs tanlanishi shart'),
  teacherId: z.coerce.number().min(1, "O'qituvchi tanlanishi shart"),
  name: z
    .string()
    .trim()
    .min(1, 'Guruh nomi kiritilishi shart')
    .max(100, 'Guruh nomi 100 belgidan oshmasligi kerak'),
  startDate: z.string().min(1, 'Boshlanish sanasi kiritilishi shart'),
  endDate: z.string().optional(),
  maxStudents: z.coerce
    .number({ invalid_type_error: "Sig'im son bo'lishi kerak" })
    .int("Butun son bo'lishi kerak")
    .min(1, "Sig'im kamida 1")
    .max(200, "Sig'im ko'pi bilan 200"),
  lessonsPerModule: z.coerce
    .number({ invalid_type_error: "Son bo'lishi kerak" })
    .int("Butun son bo'lishi kerak")
    .min(1, 'Kamida 1 dars')
    .max(60, "Ko'pi bilan 60 dars"),
});

type CreateGroupValues = z.infer<typeof createGroupSchema>;

const INITIAL_SCHEDULE: ScheduleSlot[] = [
  { dayOfWeek: 'MONDAY', startTime: '09:00', endTime: '10:30' },
  { dayOfWeek: 'WEDNESDAY', startTime: '09:00', endTime: '10:30' },
  { dayOfWeek: 'FRIDAY', startTime: '09:00', endTime: '10:30' },
];

interface CreateGroupDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// A-07: Yangi guruh ochish Drawer oynasi (ScheduleEditor bilan)
export function CreateGroupDrawer({ open, onOpenChange }: CreateGroupDrawerProps) {
  const queryClient = useQueryClient();
  const [schedule, setSchedule] = useState<ScheduleSlot[]>(INITIAL_SCHEDULE);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const coursesQuery = useQuery({
    queryKey: ['courses', { status: 'ACTIVE', size: 100 }],
    queryFn: () => listCoursesApi({ status: 'ACTIVE', size: 100 }),
    enabled: open,
  });

  const teachersQuery = useQuery({
    queryKey: ['users', { role: 'TEACHER', status: 'ACTIVE', size: 100 }],
    queryFn: () => listUsersApi({ role: 'TEACHER', status: 'ACTIVE', size: 100 }),
    enabled: open,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateGroupValues>({
    resolver: zodResolver(createGroupSchema),
    mode: 'onBlur',
    defaultValues: {
      courseId: 0,
      teacherId: 0,
      name: '',
      startDate: '',
      endDate: '',
      maxStudents: 15,
      lessonsPerModule: 12,
    },
  });

  const mutation = useMutation({
    mutationFn: createGroupApi,
    onSuccess: () => {
      toast.success('Yangi guruh yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['groups'] });
      reset();
      setSchedule(INITIAL_SCHEDULE);
      setScheduleError(null);
      onOpenChange(false);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  // Jadval va formani tekshirib backendga yuboradi
  const onSubmit = (values: CreateGroupValues) => {
    const schedErr = validateScheduleSlots(schedule);
    if (schedErr) {
      setScheduleError(schedErr);
      return;
    }
    setScheduleError(null);
    mutation.mutate({
      courseId: values.courseId,
      teacherId: values.teacherId,
      name: values.name.trim(),
      startDate: values.startDate,
      endDate: values.endDate || undefined,
      maxStudents: values.maxStudents,
      lessonsPerModule: values.lessonsPerModule,
      schedule,
    });
  };

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title="Yangi guruh yaratish"
      description="Faol kurs, o'qituvchi, sig'im va haftalik dars jadvalini kiriting."
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="create-group-form" loading={mutation.isPending}>
            Yaratish
          </Button>
        </>
      }
    >
      <form id="create-group-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Select
          label="Kurs (faqat faol kurslar)"
          required
          placeholder="Kursni tanlang..."
          error={errors.courseId?.message}
          options={(coursesQuery.data?.content ?? []).map((c) => ({
            value: String(c.id),
            label: c.name,
          }))}
          {...register('courseId')}
        />

        <Select
          label="O'qituvchi"
          required
          placeholder="O'qituvchini tanlang..."
          error={errors.teacherId?.message}
          options={(teachersQuery.data?.content ?? []).map((t) => ({
            value: String(t.id),
            label: `${t.firstName} ${t.lastName}`,
          }))}
          {...register('teacherId')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Guruh nomi"
            required
            placeholder="Masalan: Java-102"
            error={errors.name?.message}
            {...register('name')}
          />
          <Input
            type="number"
            min={1}
            max={200}
            label="Maksimal sig'im"
            required
            error={errors.maxStudents?.message}
            {...register('maxStudents')}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="date"
            label="Boshlanish sanasi"
            required
            error={errors.startDate?.message}
            {...register('startDate')}
          />
          <Input
            type="date"
            label="Tugash sanasi"
            error={errors.endDate?.message}
            {...register('endDate')}
          />
        </div>

        <Input
          type="number"
          min={1}
          max={60}
          label="1 moduldagi darslar soni"
          required
          helperText="Masalan: 8, 12 (standart 1 oylik modul) yoki 20 dars"
          error={errors.lessonsPerModule?.message}
          {...register('lessonsPerModule')}
        />

        <ScheduleEditor
          value={schedule}
          onChange={(next) => {
            setSchedule(next);
            if (scheduleError) setScheduleError(null);
          }}
          error={scheduleError ?? undefined}
        />
      </form>
    </Drawer>
  );
}
