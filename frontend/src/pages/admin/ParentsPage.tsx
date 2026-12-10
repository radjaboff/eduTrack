import { UsersListView } from '@/features/users/UsersListView';

// A-05: Ota-onalar ro'yxati sahifasi (bog'lash o'quvchi sahifasidan amalga oshiriladi)
export function ParentsPage() {
  return (
    <UsersListView
      role="PARENT"
      title="Ota-onalar"
      description="Ota-ona hisoblarini yaratish. Farzandga bog'lash o'quvchi sahifasidan amalga oshiriladi."
      createButtonLabel="Yangi ota-ona"
      createModalTitle="Yangi ota-ona qo'shish"
      emptyTitle="Hali ota-onalar yo'q"
      emptyDescription="Yangi ota-ona hisobini qo'shing va o'quvchi sahifasidan bog'lang."
    />
  );
}
