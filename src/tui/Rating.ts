import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export interface Star<M> extends Action<M> {
	readonly filled: boolean
	readonly checked: boolean
}
export const ratingItems = <M>(options: {
	readonly value: number | null
	readonly max?: number
	readonly words?: readonly string[]
	readonly clearable?: boolean
	readonly disabled?: boolean
	readonly onChange: (value: number | null) => M
}): Star<M>[] => {
	const count = options.max ?? 5
	return Array.from({ length: Number.isSafeInteger(count) && count > 0 ? count : 5 }, (_, x) => {
		const n = x + 1
		const checked = options.value === n
		return { id: String(n), x, y: 0, label: options.words?.[x] ?? String(n), disabled: !!options.disabled,
			filled: n <= (options.value ?? 0), checked, onPress: options.onChange(checked && options.clearable ? null : n) }
	})
}
export const Rating = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Star<M>[]) => {
	const current = items.find((item) => item.checked)
	return h.box.style({ flexDirection: "row" }).children(
		...items.map((item) => actionRow(h, at, item, item.filled ? "★" : "☆")),
		h.text.style({ wrapMode: "none", truncate: true }).children(`  ${current?.label ?? "—"}`),
	)
}
