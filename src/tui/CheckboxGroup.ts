import type { OpenTui } from "@effect/ui-opentui"
import { type CheckboxSelection, checkboxSelection, toggledAll, toggledChoice } from "../domain/CheckboxGroup.ts"
import { checkboxGroupLabels } from "../locale/en/checkboxGroup.ts"
import { labels } from "../locale/labels.ts"
import { type Cursor, actionStrip } from "./Actions.ts"
import { Checkbox, type CheckItem } from "./Checkbox.ts"
import { tone } from "./tone.ts"

const { t } = labels(checkboxGroupLabels)

/** Use the question as the Frame title. Reserve one extra line for the limit or error. */
export const checkboxItems = <M>(options: CheckboxSelection & {
	readonly all?: string
	readonly onChange: (value: readonly string[]) => M
}) => {
	const { allOn, allDisabled, onCount, atMax, minimum, locked } = checkboxSelection(options)
	const { value, max, all } = options
	const items: CheckItem<M>[] = options.options.map((choice, index) => {
		const checked = value.includes(choice.value)
		return { id: `choice:${choice.value}`, x: 0, y: index + 1, checked, disabled: locked(choice),
			label: choice.label, description: choice.description,
			activate: () => options.onChange(toggledChoice(options.options, value, choice.value, !checked)) }
	})
	if (all !== undefined) items.unshift({ id: "all", x: 0, y: 0, checked: allOn, indeterminate: !allOn && onCount > 0,
		label: `${all} ${onCount}/${options.options.length}`, disabled: allDisabled,
		activate: () => options.onChange(toggledAll(options.options, value, !allOn)) })
	return { items, max, atMax, minimum }
}

export const CheckboxGroup = <M>(h: OpenTui.H<M>, at: Cursor<M>, group: ReturnType<typeof checkboxItems<M>>, visible?: number) => {
	const { items, minimum, max, atMax } = group
	const hint = minimum !== undefined ? t(h, "checkboxGroup.minimum", { min: minimum })
		: max === undefined ? undefined : t(h, atMax ? "checkboxGroup.thatSMaxThe" : "checkboxGroup.upToMax", { max })
	return h.box.style({ flexDirection: "column" }).children(
		actionStrip(h, at, items, (item) => Checkbox(h, at, item), visible),
		hint !== undefined && h.text.style({ fg: minimum === undefined ? tone.muted : tone.danger, height: 1, truncate: true, wrapMode: "none" }).children(hint),
	)
}
