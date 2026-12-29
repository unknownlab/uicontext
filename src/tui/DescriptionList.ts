import type { OpenTui } from "@effect/ui-opentui"
import { descriptionListLabels } from "../locale/en/descriptionList.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { type Action, type Cursor, hot, point } from "./Actions.ts"
import { tone, windowAround } from "./tone.ts"

const { t } = labels(descriptionListLabels)

export interface DescriptionItem {
	/** Stable across refreshes. Use a distinct id when terms repeat. */
	readonly id?: string | undefined
	readonly term: string
	readonly value: string
	readonly hint?: string | undefined
	readonly copy?: string | undefined
}

export interface DescriptionListOptions<M> {
	readonly items: readonly DescriptionItem[]
	readonly label?: string | undefined
	readonly layout?: "rows" | "columns" | undefined
	/** Pane width in terminal cells. */
	readonly width: number
	/** The owner writes the exact payload and reports whether the clipboard accepted it. */
	readonly onCopy?: ((text: string) => M) | undefined
}

/** Every pair can receive focus, including a read-only one. Only Enter or the explicit Copy
 * target requests a write. Rebuild the same geometry for actionKeys and the view on resize. */
export const descriptionItems = <M>(h: LabelOwner, options: DescriptionListOptions<M>) => {
	const columns = options.layout === "columns" ? Math.max(1, Math.min(options.items.length, Math.floor(options.width / 32))) : 1
	const copy = t(h, "descriptionList.copy")
	const items = options.items.map((entry, i) => {
		const value = entry.copy
		const write = options.onCopy
		const label = `${entry.term}: ${entry.value}`
		const action: Action<M> = { id: entry.id ?? entry.term, label, x: i % columns, y: Math.floor(i / columns),
			...(value !== undefined && write && { activate: () => write(value) }) }
		return { ...action, hint: entry.hint }
	})
	return { label: options.label, columns, copy, items }
}

export const DescriptionList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof descriptionItems<M>>, height: number) => {
	const { columns, items } = list
	const current = items.find((item) => item.id === at.focus.last[at.block]) ?? items[0]
	const title = list.label && height > 1 ? list.label : undefined
	const room = height - (title ? 1 : 0)
	const detail = room > 1 && current ? [current.label, current.hint].filter(Boolean).join(" · ") : undefined
	// Keep at least one row. The focused value can wrap below it instead of being clipped twice.
	const lines = detail ? Math.min(3, room - 1, Math.ceil(room / 2)) : 0
	const { start, end } = windowAround(Math.ceil(items.length / columns), current?.y ?? 0, Math.max(1, room - lines))
	return h.box.style({ flexDirection: "column", minHeight: 0, overflow: "hidden" }).children(
		!!title && h.text.style({ height: 1, wrapMode: "none", truncate: true, fg: tone.muted }).children(title),
		Array.from({ length: end - start }, (_, offset) => {
			const row = start + offset
			return h.box.key(String(row)).style({ flexDirection: "row", height: 1 }).children(
				items.slice(row * columns, (row + 1) * columns).map((item) => {
					const active = hot(at, item.id)
					return h.box.key(item.id).style({ flexDirection: "row", width: `${100 / columns}%`, minWidth: 0,
						paddingRight: item.x < columns - 1 ? 1 : 0 }).children(
						h.text.style({ flexGrow: 1, flexShrink: 1, minWidth: 0, wrapMode: "none", truncate: true,
							fg: active ? tone.selectedFg : tone.fg, bg: active ? tone.accent : tone.background })
							.on("mousedown", ({ button }) => button === 0 ? at.move(point(at.focus, at.block, item.id)) : undefined)
							.children(`${active ? "›" : " "} ${item.label}`),
						item.activate && h.text.style({ height: 1, flexShrink: 0, fg: tone.accent, selectable: false })
							.on("mousedown", ({ button }) => button === 0 ? item.activate?.() : undefined).children(` [${list.copy}]`))
				}))
		}),
		!!detail && h.text.style({ maxHeight: lines, wrapMode: "char", fg: tone.muted }).children(detail),
	)
}
