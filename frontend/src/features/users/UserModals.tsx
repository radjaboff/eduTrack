import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { z } from 'zod';
import { handleFormApiError } from '@/api/errors';
import type { User } from '@/api/types';
import { createUserApi, resetUserPasswordApi, updateUserApi } from '@/api/users.api';
import { Modal } from '@/components/shared/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PhoneInput } from '@/components/ui/PhoneInput';

// Yangi foydalanuvchi yaratish formasi validatsiyasi
const createUserSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, 'Ism kiritilishi shart')
    .max(80, 'Ism 80 belgidan oshmasligi kerak'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Familiya kiritilishi shart')
    .max(80, 'Familiya 80 belgidan oshmasligi kerak'),
  phone: z
    .string()
    .trim()
    .regex(/^\+998\d{9}$/, 'Telefon formati: +998 va 9 raqam'),
  password: z
    .string()
    .trim()
    .min(8, "Parol kamida 8 belgidan iborat bo'lishi kerak")
    .max(72, 'Parol 72 belgidan oshmasligi kerak'),
});

// Foydalanuvchini tahrirlash formasi validatsiyasi
const updateUserSchema = createUserSchema.omit({ password: true });

// Parolni tiklash formasi validatsiyasi
const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .trim()
    .min(8, "Yangi parol kamida 8 belgidan iborat bo'lishi kerak")
    .max(72, 'Parol 72 belgidan oshmasligi kerak'),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type UpdateUserFormValues = z.infer<typeof updateUserSchema>;
type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

interface CreateUserModalProps {
  role: 'TEACHER' | 'STUDENT' | 'PARENT';
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// A-02/A-04/A-05: Yangi o'quvchi, o'qituvchi yoki ota-ona yaratish modali
export function CreateUserModal({ role, title, open, onOpenChange }: CreateUserModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    mode: 'onBlur',
    defaultValues: { firstName: '', lastName: '', phone: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: CreateUserFormValues) =>
      createUserApi({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: values.phone.trim(),
        password: values.password.trim(),
        role,
      }),
    onSuccess: () => {
      toast.success('Foydalanuvchi yaratildi');
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      reset();
      onOpenChange(false);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  // Modal yopilganda maydonlarni tozalaydi
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => handleOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="create-user-form" loading={mutation.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form
        id="create-user-form"
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Ism" required error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Familiya" required error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <PhoneInput
              label="Telefon raqam"
              required
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.phone?.message}
            />
          )}
        />
        <PasswordInput
          label="Boshlang'ich parol"
          required
          placeholder="Kamida 8 ta belgi"
          error={errors.password?.message}
          {...register('password')}
        />
      </form>
    </Modal>
  );
}

interface EditUserModalProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Foydalanuvchi ismi, familiyasi va telefonini tahrirlash modali
export function EditUserModal({ user, open, onOpenChange }: EditUserModalProps) {
  const queryClient = useQueryClient();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UpdateUserFormValues>({
    resolver: zodResolver(updateUserSchema),
    mode: 'onBlur',
    defaultValues: { firstName: '', lastName: '', phone: '' },
  });

  useEffect(() => {
    if (open && user) {
      reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      });
    }
  }, [open, user, reset]);

  const mutation = useMutation({
    mutationFn: (values: UpdateUserFormValues) =>
      updateUserApi(user!.id, {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: values.phone.trim(),
      }),
    onSuccess: () => {
      toast.success("Ma'lumotlar yangilandi");
      void queryClient.invalidateQueries({ queryKey: ['users'] });
      if (user) void queryClient.invalidateQueries({ queryKey: ['user', user.id] });
      onOpenChange(false);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Foydalanuvchini tahrirlash"
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="edit-user-form" loading={mutation.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form
        id="edit-user-form"
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="Ism" required error={errors.firstName?.message} {...register('firstName')} />
          <Input label="Familiya" required error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <PhoneInput
              label="Telefon raqam"
              required
              value={field.value}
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

interface ResetPasswordModalProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Admin tomonidan foydalanuvchi parolini tiklash modali
export function ResetPasswordModal({ user, open, onOpenChange }: ResetPasswordModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    defaultValues: { newPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: ResetPasswordFormValues) =>
      resetUserPasswordApi(user!.id, values.newPassword.trim()),
    onSuccess: () => {
      toast.success('Parol yangilandi');
      reset();
      onOpenChange(false);
    },
    onError: (err) => handleFormApiError(err, setError),
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  return (
    <Modal
      open={open}
      onOpenChange={handleOpenChange}
      title={user ? `${user.firstName} ${user.lastName} — parolni tiklash` : 'Parolni tiklash'}
      footer={
        <>
          <Button variant="secondary" disabled={mutation.isPending} onClick={() => handleOpenChange(false)}>
            Bekor qilish
          </Button>
          <Button type="submit" form="reset-password-form" loading={mutation.isPending}>
            Yangilash
          </Button>
        </>
      }
    >
      <form
        id="reset-password-form"
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        noValidate
        className="space-y-4"
      >
        <PasswordInput
          label="Yangi parol"
          required
          placeholder="Kamida 8 ta belgi"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
      </form>
    </Modal>
  );
}
