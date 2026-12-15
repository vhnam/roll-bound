import { AddFilmRollForm } from '#/features/film-rolls';
export default async function AddFilmRollPage({
  searchParams,
}: {
  searchParams: Promise<{ filmStockId?: string }>;
}) {
  const { filmStockId } = await searchParams;
  return <AddFilmRollForm filmStockId={filmStockId} />;
}
