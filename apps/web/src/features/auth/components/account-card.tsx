'use client';

import { Button } from '@roll-bound/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@roll-bound/ui/components/card';
import { FieldError } from '@roll-bound/ui/components/field';
import { useSessionSync } from '@/features/auth/hooks/use-session-sync';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';
import type { SessionUser } from '@/shared/lib/session';

export function AccountCard({ user }: { user: SessionUser }) {
  useSessionSync(user.id);
  const { pending, error, signOut } = useSignOut();

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-lg">Signed in as {user.name}</h1>
        </CardTitle>
        <CardDescription>{user.email}</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldError errors={error ? [{ message: error }] : []} />
      </CardContent>
      <CardFooter>
        <Button variant="outline" disabled={pending} onClick={signOut}>
          {pending ? 'Signing out…' : 'Sign out'}
        </Button>
      </CardFooter>
    </Card>
  );
}
