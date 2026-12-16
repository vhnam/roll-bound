import { EditScannerForm } from '#/features/scanners/components/scanner-form';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditScannerForm id={id} />;
}
