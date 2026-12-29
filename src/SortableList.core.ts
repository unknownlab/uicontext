import { type LabelOwner, labels } from "./locale/labels.ts"
import { lineItemsLabels } from "./locale/en/lineItems.ts"

const { t } = labels(lineItemsLabels)
export const moveItem = <A>(items: ReadonlyArray<A>, from: number, to: number): ReadonlyArray<A> => {
	if (from === to || from < 0 || from >= items.length) return items
	const next = [...items]
	next.splice(Math.max(0, Math.min(next.length - 1, to)), 0, ...next.splice(from, 1))
	return next
}

export interface SortOptions<M> {
	readonly label: string
	readonly items: readonly { readonly id: string; readonly label: string; readonly description?: string; readonly meta?: string }[]
	readonly onReorder: (from: number, to: number) => M
	readonly numbered?: boolean
	readonly disabled?: boolean
}

/** An explicit step asks once and leaves order, undo and rejection to the owner. */
export const sortableRows = <M>(options: SortOptions<M>) => options.items.map((item, index) => {
	const position = `${index + 1}/${options.items.length}`
	const moves = [-1, 1].map((delta) => {
		const to = index + delta
		return { id: `${delta}:${item.id}`, sign: delta < 0 ? "↑" : "↓", disabled: !!options.disabled || to < 0 || to >= options.items.length,
			label: (h: LabelOwner) => t(h, delta < 0 ? "lineItems.moveNameUp" : "lineItems.moveNameDown", { name: item.label }),
			activate: () => options.onReorder(index, to) }
	})
	return { item, position, moves, title: `${options.numbered ? `${index + 1}. ` : ""}${item.label}` }
})
