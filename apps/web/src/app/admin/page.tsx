import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Admin' };

export default function AdminHomePage() {
  return (
    <div className="p-6">
      <h1 className="font-heading text-lg">Admin</h1>
    </div>
  );
}
