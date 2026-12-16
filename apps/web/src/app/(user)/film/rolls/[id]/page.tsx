import { RollDetailsWithDevelopment } from './roll-details-with-development';
export default async function FilmRollPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RollDetailsWithDevelopment id={id} />;
}
