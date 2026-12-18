import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { type FieldValues } from 'react-hook-form';

import type { FieldControlProps } from '#/shared/components/form/field-props';
import { SearchSelectField } from '#/shared/components/form/search-select-field';

const currencyCodes = Intl.supportedValuesOf('currency');

/** A currency picker shared by purchase forms. */
export function CurrencyField<Values extends FieldValues, Output>({
  control,
  name,
  value,
  placeholder,
  onValueChange,
}: FieldControlProps<Values, string, Output> & {
  value: string;
  placeholder?: string;
  onValueChange?: () => void;
}) {
  const translate = useTranslations('form.currency');
  const locale = useLocale();
  const currencies = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'currency' });
    return currencyCodes.map((code) => ({
      value: code,
      label: code,
      // Searched after the code, so "dong" finds VND.
      detail: names.of(code),
    }));
  }, [locale]);
  return (
    <SearchSelectField
      control={control}
      name={name}
      label={translate('label')}
      placeholder={placeholder ?? translate('search')}
      options={[
        ...currencies,
        ...(value && !currencies.some((currency) => currency.value === value)
          ? [{ value, label: value }]
          : []),
        { value: '', label: translate('notSet'), pinned: true },
      ]}
      onValueChange={onValueChange}
    />
  );
}
