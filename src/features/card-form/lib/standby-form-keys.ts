// Key of each standby form in the standby card forms group (0: 2nd form, 1: 3rd form)
export function getStandbyFormKey(index: number): string {
  return `standbyForm${index + 2}`;
}
