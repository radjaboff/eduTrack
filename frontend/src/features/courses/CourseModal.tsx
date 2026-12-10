import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { createCourseApi, updateCourseApi } from '@/api/courses.api';
import { handleFormApiError } from '@/api/errors';
import type { Course } from '@/api/types';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

// Kurs yaratish va tahrirlash formasi sxemasi (CourseRequest.java asosida)
const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Kurs nomi kiritilishi shart')
    .max(150, 'Kurs nomi 150 belgidan oshmasligi kerak'),
  description: z.string().trim().max(2000, 'Tavsif 2000 belgidan oshmasligi kerak').optional(),
  price: z.coerce
    .number({ invalid_type_error: "Narx son bo'lishi kerak" })
    .min(0, "Narx manfiy bo'lmasligi kerak"),
  durationMonths: z.coerce
    .number({ invalid_type_error: "Davomiylik son bo'lishi kerak" })
    .int("Butun son bo'lishi kerak")
    .min(1, 'Davomiylik kamida 1 oy')
    .max(60, "Davomiylik ko'pi bilan 60 oy"),
});

type CourseFormValues = z.infer<typeof courseSchema>;

interface CourseModalProps {
  course: Course | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// A-06: Yangi kurs qo'shish yoki mavjud kursni tahrirlash modali
export function CourseModal({ course, open, onOpenChange }: CourseModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(course);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      durationMonths: 3,
    },
  });

  useEffect(() => {
    if (open) {
      if (course) {
        reset({
          name: course.name,
          description: course.description ?? '',
          price: course.price,
          durationMonths: course.durationMonths,
        });
      } else {
        reset({ name: '', description: '', price: 0, durationMonths: 3 });
      }
    }
  }, [open, course, reset]);

  const mutation = useMutation({
    mutationFn: (values: CourseFormValues) => {
      const payload = {
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
        price: values.price,
        durationMonths: values.durationMonths,
      };
      return isEditing ? updateCourseApi(course!.id, payload) : createCourseApi(payload);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Kurs yangilandi' : 'Kurs yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['courses'] });
      onOpenChange(false);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? 'Kursni tahrirlash' : 'Yangi kurs yaratish'}
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="course-form" loading={mutation.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form
        id="course-form"
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        noValidate
        className="space-y-4"
      >
        <Input
          label="Kurs nomi"
          required
          placeholder="Masalan: Backend Java Spring Boot"
          error={errors.name?.message}
          {...register('name')}
        />
        <div className="space-y-1.5">
          <label htmlFor="course-desc" className="block text-sm font-medium text-text">
            Tavsif
          </label>
          <textarea
            id="course-desc"
            rows={3}
            placeholder="Kurs haqida qisqacha ma'lumot..."
            className="w-full rounded-control border border-border bg-sidebar p-3 text-sm text-text placeholder:text-muted/70 hover:border-border-hover focus:border-primary-600"
            {...register('description')}
          />
          {errors.description?.message && (
            <p className="text-xs text-danger" role="alert">
              {errors.description.message}
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            type="number"
            min={0}
            step="1000"
            label="Narxi (so'm)"
            required
            error={errors.price?.message}
            {...register('price')}
          />
          <Input
            type="number"
            min={1}
            max={60}
            label="Davomiyligi (oy)"
            required
            error={errors.durationMonths?.message}
            {...register('durationMonths')}
          />
        </div>
      </form>
    </Modal>
  );
}
