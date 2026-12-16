import { EditRollWithScans } from './edit-roll-with-scans';
export default async function EditFilmRollPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filmStockId?: string; resumeRoll?: string }>;
}) {
  const { id } = await params;
  const { filmStockId, resumeRoll } = await searchParams;
  return (
    <EditRollWithScans
      id={id}
      filmStockId={filmStockId}
      resumeRoll={resumeRoll === '1'}
    />
  );
}
