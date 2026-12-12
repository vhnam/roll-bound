'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { onAdminRefused } from '#/shared/lib/api-client';

/** Shows "not found" when the admin role is removed while an admin screen is open (spec: WS12). */
export function AdminAccessGuard() {
  const router = useRouter();
  // The server checks the role again and renders "not found", as for a reload.
  useEffect(() => onAdminRefused(() => router.refresh()), [router]);
  return null;
}
