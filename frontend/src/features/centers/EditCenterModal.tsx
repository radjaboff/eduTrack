import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { updateCenterApi } from '@/api/centers.api';
import { handleFormApiError } from '@/api/errors';
import type { Center } from '@/api/types';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PhoneInput } from '@/components/ui/PhoneInput';

// Markaz ma'lumotlarini tahrirlash formasi sxemasi (UpdateCenterRequest.java asosida)
const updateCenterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Markaz nomi kiritilishi shart')
    .max(150, 'Markaz nomi 150 belgidan oshmasligi kerak'),
  address: z.string().trim().max(255, 'Manzil 255 belgidan oshmasligi kerak').optional(),
  phone: z
    .string()
    .trim()
    .refine((val) => !val || /^\+998\d{9}$/.test(val), 'Telefon formati: +998 va 9 raqam')
    .optional(),
});

type UpdateCenterFormValues = z.infer<typeof updateCenterSchema>;

interface EditCenterModalProps {
  center: Center;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// S-02: Markaz nomi, manzili va telefonini tahrirlash modali
export function EditCenterModal({ center, open, onOpenChange }: EditCenterModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UpdateCenterFormValues>({
    resolver: zodResolver(updateCenterSchema),
    mode: 'onBlur',
    defaultValues: {
      name: center.name,
      address: center.address ?? '',
      phone: center.phone ?? '',
    },
  });

  // Modal ochilganda joriy markaz qiymatlarini formaga joylaydi
  useEffect(() => {
    if (open) {
      reset({
        name: center.name,
        address: center.address ?? '',
        phone: center.phone ?? '',
      });
    }
  }, [open, center, reset]);

  const mutation = useMutation({
    mutationFn: (payload: UpdateCenterFormValues) =>
      updateCenterApi(center.id, {
        name: payload.name.trim(),
        address: payload.address?.trim() || undefined,
        phone: payload.phone?.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Markaz ma'lumotlari yangilandi");
      void queryClient.invalidateQueries({ queryKey: ['centers'] });
      void queryClient.invalidateQueries({ queryKey: ['center', center.id] });
      onOpenChange(false);
    },
    onError: (err) => {
      handleFormApiError(err, setError);
    },
  });

  // Tahrirlash formasini yuboradi
  const onSubmit = (values: UpdateCenterFormValues) => {
    mutation.mutate(values);
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Markaz ma'lumotlarini tahrirlash"
      footer={
        <>
          <Button
            variant="secondary"
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Bekor qilish
          </Button>
          <Button type="submit" form="edit-center-form" loading={mutation.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="edit-center-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Input
          label="Markaz nomi"
          required
          error={errors.name?.message}
          {...register('name')}
        />
        <Input label="Manzil" error={errors.address?.message} {...register('address')} />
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
      </form>
    </Modal>
  );
}
