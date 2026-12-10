import { useNavigate } from 'react-router-dom';
import { UsersListView } from '@/features/users/UsersListView';

// A-02: Markaz o'quvchilari ro'yxati sahifasi
export function StudentsPage() {
  const navigate = useNavigate();

  return (
    <UsersListView
      role="STUDENT"
      title="O'quvchilar"
      description="Markaz o'quvchilarini qo'shish, tahrirlash va guruhlarga biriktirish"
      createButtonLabel="Yangi o'quvchi"
      createModalTitle="Yangi o'quvchi qo'shish"
      emptyTitle="Hali o'quvchilar yo'q"
      emptyDescription="Birinchi o'quvchini qo'shib, uni guruhga yozing."
      onOpenUser={(user) => navigate(`/admin/students/${user.id}`)}
    />
  );
}
