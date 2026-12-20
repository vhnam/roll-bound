/** The last choice of a roll's camera picker: it leaves for Add camera. */
export const addCameraOption = (label: string, onSelect: () => void) => ({
  value: 'add-new-camera',
  label,
  onSelect,
});
