import { FilmRollDetails } from '#/features/film-rolls';
export default async function FilmRollPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <FilmRollDetails id={id} />;
}
