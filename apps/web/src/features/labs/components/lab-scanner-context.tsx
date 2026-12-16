'use client';

import {
  createContext,
  useContext,
  type ComponentType,
  type ReactNode,
} from 'react';
import type { Control } from 'react-hook-form';

import type { Scanner } from '@roll-bound/contracts';

import type { LabFormValues } from '#/features/labs/schema/lab-form.schema';

type ChoiceProps = {
  control: Control<LabFormValues>;
  name: 'scannerChoice';
  label: string;
  publicOnly?: boolean;
  onAddScanner: () => void;
  onValueChange: () => void;
};
type Integration = { Choice: ComponentType<ChoiceProps>; scanners: Scanner[] };
const Context = createContext<Integration | null>(null);
export function LabScannerProvider({
  value,
  children,
}: {
  value: Integration;
  children: ReactNode;
}) {
  return <Context value={value}>{children}</Context>;
}
export function useLabScanners() {
  const value = useContext(Context);
  if (!value) throw new Error('Lab scanner integration is missing');
  return value;
}
