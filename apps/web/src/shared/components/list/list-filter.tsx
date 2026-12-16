import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

/** One filter in a list's frame header. Its trigger names the chosen option. */
export function ListFilter({
  label,
  value,
  options,
  onChange,
}: {
  /** The filter's title: "Filter by country". */
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <FilterCombobox
      triggerLabel={
        options.find((option) => option.value === value)?.label ?? label
      }
      title={label}
      searchLabel={label.replace(/^Filter by /, 'Search ')}
      options={options}
      value={value}
      onValueChange={onChange}
    />
  );
}
