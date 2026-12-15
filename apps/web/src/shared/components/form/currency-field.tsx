import { type FieldValues } from 'react-hook-form';

import type { FieldControlProps } from '#/shared/components/form/field-props';
import { SearchSelectField } from '#/shared/components/form/search-select-field';

const currencyNames = new Intl.DisplayNames(['en'], { type: 'currency' });
const currencies = Intl.supportedValuesOf('currency').map((code) => ({
  value: code,
  label: code,
  // Searched after the code, so "dong" finds VND.
  detail: currencyNames.of(code),
}));

/** A currency picker shared by purchase forms. */
export function CurrencyField<Values extends FieldValues, Output>({
  control,
  name,
  value,
  placeholder = 'Search currencies',
  onValueChange,
}: FieldControlProps<Values, string, Output> & {
  value: string;
  placeholder?: string;
  onValueChange?: () => void;
}) {
  return (
    <SearchSelectField
      control={control}
      name={name}
      label="Currency"
      placeholder={placeholder}
      options={[
        ...currencies,
        ...(value && !currencies.some((currency) => currency.value === value)
          ? [{ value, label: value }]
          : []),
        { value: '', label: 'Not set', pinned: true },
      ]}
      onValueChange={onValueChange}
    />
  );
}
