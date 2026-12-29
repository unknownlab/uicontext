/** A pressed item always releases. Otherwise replace the selection unless multiple is on. */
export const toggled = (current: readonly string[], value: string, multiple: boolean): readonly string[] =>
	current.includes(value) ? current.filter((v) => v !== value) : multiple ? [...current, value] : [value]
