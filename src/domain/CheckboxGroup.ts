export interface CheckboxChoice {
	readonly value: string
	readonly label: string
	/** What turning it on does. */
	readonly description?: string | undefined
	readonly disabled?: boolean | undefined
}

export interface CheckboxSelection {
	readonly options: readonly CheckboxChoice[]
	readonly value: readonly string[]
	readonly disabled?: boolean | undefined
	readonly min?: number | undefined
	readonly max?: number | undefined
	readonly showErrors?: boolean | undefined
}

/** The values after turning a choice on or off, in the options' order. */
export const toggledChoice = (options: readonly CheckboxChoice[], value: readonly string[], choice: string, on: boolean) =>
	options.map((o) => o.value).filter((v) => (v === choice ? on : value.includes(v)))

/** All changes enabled choices only. Locked values still count toward the limit. */
export const toggledAll = (options: readonly CheckboxChoice[], value: readonly string[], on: boolean) =>
	options.filter((o) => (o.disabled === true ? value.includes(o.value) : on)).map((o) => o.value)

export const checkboxSelection = ({ options, value, disabled, max, min, showErrors }: CheckboxSelection) => {
	const selected = new Set(value)
	const enabled = options.filter((o) => !o.disabled)
	const onCount = options.filter((o) => selected.has(o.value)).length
	const remaining = enabled.filter((o) => !selected.has(o.value)).length
	const allOn = enabled.length > 0 && remaining === 0
	const atMax = max !== undefined && onCount >= max
	return {
		onCount, allOn, atMax,
		// Never silently pick a subset when the whole selection would exceed max.
		allDisabled: !!disabled || !enabled.length || (!allOn && max !== undefined && onCount + remaining > max),
		minimum: showErrors && min !== undefined && onCount < min ? min : undefined,
		locked: (choice: CheckboxChoice) => !!(disabled || choice.disabled || (atMax && !selected.has(choice.value))),
	}
}
