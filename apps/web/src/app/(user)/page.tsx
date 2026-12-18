import { getTranslations } from 'next-intl/server';

export default async function HomePage() {
  const translate = await getTranslations('shell.nav');
  return (
    <div className="p-6">
      <h1 className="font-heading text-lg">{translate('home')}</h1>
    </div>
  );
}
