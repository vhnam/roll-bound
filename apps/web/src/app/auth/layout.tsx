import type { PropsWithChildren } from 'react';

import { AuthBrandPanel } from '#/features/auth';

export default function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <AuthBrandPanel />
      <main className="flex items-center justify-center p-6">{children}</main>
    </div>
  );
}
