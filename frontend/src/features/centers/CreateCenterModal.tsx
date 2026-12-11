import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { createCenterApi } from '@/api/centers.api';
import { handleFormApiError } from '@/api/errors';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PhoneInput } from '@/components/ui/PhoneInput';

// Yangi markaz va uning birinchi adminini yaratish sxemasi (CreateCenterRequest.java asosida)
const createCenterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Markaz nomi kiritilishi shart')
    .max(150, 'Markaz nomi 150 belgidan oshmasligi kerak'),
  address: z.string().trim().max(255, 'Manzil 255 belgidan oshmasligi kerak').optional(),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^\+998\d{9}$/.test(val),
      'Telefon formati: +998 va 9 raqam',
    )
    .optional(),
  adminFirstName: z
    .string()
    .trim()
    .min(1, 'Admin ismi kiritilishi shart')
    .max(80, 'Ism 80 belgidan oshmasligi kerak'),
  adminLastName: z
    .string()
    .trim()
    .min(1, 'Admin familiyasi kiritilishi shart')
    .max(80, 'Familiya 80 belgidan oshmasligi kerak'),
  adminPhone: z
    .string()
    .trim()
    .regex(/^\+998\d{9}$/, 'Telefon formati: +998 va 9 raqam'),
  adminPassword: z
    .string()
    .trim()
    .min(8, "Parol kamida 8 belgidan iborat bo'lishi kerak")
    .max(72, 'Parol 72 belgidan oshmasligi kerak'),
});

type CreateCenterFormValues = z.infer<typeof createCenterSchema>;

interface CreateCenterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// S-01: Ikki bo'limli yangi markaz yaratish modali (Markaz + Administrator)
export function CreateCenterModal({ open, onOpenChange }: CreateCenterModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateCenterFormValues>({
    resolver: zodResolver(createCenterSchema),
    mode: 'onBlur',
    defaultValues: {
      name: '',
      address: '',
      phone: '',
      adminFirstName: '',
      adminLastName: '',
      adminPhone: '',
      adminPassword: '',
    },
  });

  const mutation = useMutation({
    mutationFn: createCenterApi,
    onSuccess: (created, variables) => {
      const onboardingText = [
        `Markaz: ${created.name}`,
        `Admin login: ${variables.adminPhone}`,
        `Parol: ${variables.adminPassword}`,
      ].join('\n');
      toast.success('Yangi markaz yaratildi', {
        action: {
          label: 'Kirishni nusxalash',
          onClick: () => {
            void navigator.clipboard.writeText(onboardingText);
          },
        },
      });
      void queryClient.invalidateQueries({ queryKey: ['centers'] });
      reset();
      onOpenChange(false);
    },
    onError: (err) => {
      handleFormApiError(err, setError);
    },
  });

  // Formani tozalab backendga yuboradi
  const onSubmit = (values: CreateCenterFormValues) => {
    mutation.mutate({
      name: values.name.trim(),
      address: values.address?.trim() || undefined,
      phone: values.phone?.trim() || undefined,
      adminFirstName: values.adminFirstName.trim(),
      adminLastName: values.adminLastName.trim(),
      adminPhone: values.adminPhone.trim(),
      adminPassword: values.adminPassword.trim(),
    });
  };

  // Modal yopilganda formani tozalaydi
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      reset();
    }
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title="Yangi markaz yaratish"
      description="Markaz bilan birga uning birinchi administratori ham yaratiladi."
      size="lg"
      footer={
        <>
          <Button
            variant="secondary"
            disabled={mutation.isPending}
            onClick={() => handleOpenChange(false)}
          >
            Bekor qilish
          </Button>
          <Button type="submit" form="create-center-form" loading={mutation.isPending}>
            Yaratish
          </Button>
        </>
      }
    >
      <form id="create-center-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* 1-bo'lim: Markaz ma'lumotlari */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-text border-b border-border pb-2">
            1. Markaz ma'lumotlari
          </h3>
          <Input
            label="Markaz nomi"
            required
            placeholder="Masalan: Qarshi IT Academy"
            error={errors.name?.message}
            {...register('name')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Manzil"
              placeholder="Shahar, ko'cha va uy raqami"
              error={errors.address?.message}
              {...register('address')}
            />
            <Controller
              name="phone"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  label="Markaz telefoni"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.phone?.message}
                />
              )}
            />
          </div>
        </div>

        {/* 2-bo'lim: Administrator ma'lumotlari */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-text border-b border-border pb-2">
            2. Markaz administratori
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Ismi"
              required
              placeholder="Dilshod"
              error={errors.adminFirstName?.message}
              {...register('adminFirstName')}
            />
            <Input
              label="Familiyasi"
              required
              placeholder="Karimov"
              error={errors.adminLastName?.message}
              {...register('adminLastName')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Controller
              name="adminPhone"
              control={control}
              render={({ field }) => (
                <PhoneInput
                  label="Admin telefoni (login)"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.adminPhone?.message}
                />
              )}
            />
            <PasswordInput
              label="Admin paroli"
              required
              placeholder="Kamida 8 ta belgi"
              error={errors.adminPassword?.message}
              {...register('adminPassword')}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
