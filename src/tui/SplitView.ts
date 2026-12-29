import type { OpenTui } from "@effect/ui-opentui"
import { type Action, actionRow, type Cursor } from "./Actions.ts"

/** The owner uses these widths for both its action layout and its rendered panes. A zero width
 * excludes that pane from navigation, without clearing the selected row or its draft. */
export const splitItems = <M>(options: {
	readonly columns: number
	readonly listWidth?: number
	readonly minDetail?: number
	readonly open: boolean
	readonly backLabel: string
	readonly onBack: M
}) => {
	const total = Math.max(0, Math.floor(options.columns))
	const min = Math.max(1, options.minDetail ?? 32)
	const wide = total >= min + 21
	const list = !options.open ? total : wide ? Math.min(total - min - 1, Math.max(20, options.listWidth ?? Math.floor(total / 3))) : 0
	const detail = options.open ? total - list - (wide ? 1 : 0) : 0
	const items: Action<M>[] = options.open ? [{ id: "back", label: options.backLabel, x: 0, y: 0, onPress: options.onBack }] : []
	return { list, detail, items, back: options.open ? options.onBack : undefined }
}

export const SplitView = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, split: ReturnType<typeof splitItems<M>>,
	list: OpenTui.NoTextInput<M, R>, detail: OpenTui.NoTextInput<M, R>) =>
	h.box.style({ flexDirection: "row", gap: 1, minHeight: 0 }).children(
		split.list > 0 && h.box.key("list").style({ width: split.list, flexDirection: "column", overflow: "hidden" }).children(list),
		split.detail > 0 && h.box.key("detail").style({ width: split.detail, flexDirection: "column", overflow: "hidden" }).children(
			split.items.map((item) => actionRow(h, at, item, item.label)), detail))
