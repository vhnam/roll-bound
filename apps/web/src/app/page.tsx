import { AccountCard } from '@/features/auth';
import { requireSessionUser } from '@/shared/lib/session';

export default async function HomePage() {
  const user = await requireSessionUser();
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <AccountCard user={user} />
    </main>
  );
}
