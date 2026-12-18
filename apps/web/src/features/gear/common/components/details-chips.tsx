import { useTranslations } from 'next-intl';

type DetailsChipsProps = {
  /** The list's accessible name, such as "Aperture markings". */
  label: string;
  values: string[];
};

/** Recorded values as read-only chips on a details screen; "Not recorded" for none. */
export function DetailsChips({ label, values }: DetailsChipsProps) {
  const translate = useTranslations('common');
  if (values.length === 0) {
    return <p className="text-muted-foreground">{translate('notRecorded')}</p>;
  }
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {values.map((value) => (
        <li
          key={value}
          className="flex h-8 items-center border border-primary/50 bg-primary/10 px-2.5 font-mono"
        >
          {value}
        </li>
      ))}
    </ul>
  );
}
