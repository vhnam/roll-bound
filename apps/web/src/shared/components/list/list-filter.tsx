import { FilterCombobox } from '@roll-bound/ui/composed/filter-combobox';

/** One filter in a list's frame header. Its trigger names the chosen option. */
export function ListFilter({
  label,
  value,
  options,
  onChange,
  searchLabel,
}: {
  /** The filter's title: "Filter by country". */
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  /** The filter's search box label; defaults to the title with "Filter by" turned into "Search". */
  searchLabel?: string;
}) {
  return (
    <FilterCombobox
      triggerLabel={
        options.find((option) => option.value === value)?.label ?? label
      }
      title={label}
      searchLabel={searchLabel ?? label.replace(/^Filter by /, 'Search ')}
      options={options}
      value={value}
      onValueChange={onChange}
    />
  );
}
