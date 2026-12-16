'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { LabScannerProvider } from '#/features/labs';
import { ScannerChoiceField } from '#/features/scanners';
import { fetchScanners } from '#/features/scanners/queries/scanners.apis';

export function LabScanners({ children }: { children: ReactNode }) {
  const query = useQuery({
    queryKey: ['scanners'],
    queryFn: ({ signal }) => fetchScanners(signal),
  });
  return (
    <LabScannerProvider
      value={{ Choice: ScannerChoiceField, scanners: query.data ?? [] }}
    >
      {children}
    </LabScannerProvider>
  );
}
