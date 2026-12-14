import { RollScreen } from '#/features/film-rolls/components/film-rolls';
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RollScreen id={id} edit />;
}
