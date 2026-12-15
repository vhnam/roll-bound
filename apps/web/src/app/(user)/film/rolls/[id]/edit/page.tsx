import { EditFilmRollForm } from '#/features/film-rolls';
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
    <EditFilmRollForm
      id={id}
      filmStockId={filmStockId}
      resumeRoll={resumeRoll === '1'}
    />
  );
}
