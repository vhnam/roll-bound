import { EditFilmRollForm } from '#/features/film-rolls';
export default async function EditFilmRollPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditFilmRollForm id={id} />;
}
