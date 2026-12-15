import { AddFilmRollForm } from '#/features/film-rolls';
export default async function AddFilmRollPage({
  searchParams,
}: {
  searchParams: Promise<{ filmStockId?: string; resumeRoll?: string }>;
}) {
  const { filmStockId, resumeRoll } = await searchParams;
  return (
    <AddFilmRollForm
      filmStockId={filmStockId}
      resumeRoll={resumeRoll === '1'}
    />
  );
}
