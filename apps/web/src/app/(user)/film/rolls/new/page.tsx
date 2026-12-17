import { AddRollForm } from '#/app/(user)/film/rolls/roll-form-fields';
export default async function AddFilmRollPage({
  searchParams,
}: {
  searchParams: Promise<{ filmStockId?: string; resumeRoll?: string }>;
}) {
  const { filmStockId, resumeRoll } = await searchParams;
  return (
    <AddRollForm filmStockId={filmStockId} resumeRoll={resumeRoll === '1'} />
  );
}
