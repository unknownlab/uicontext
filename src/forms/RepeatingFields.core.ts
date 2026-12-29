import { formatCount } from "../domain/Format.ts"
import { type LabelOwner, labels, localeRead } from "../locale/labels.ts"
import { lineItemsLabels } from "../locale/en/lineItems.ts"
import { repeatingFieldsLabels } from "../locale/en/repeatingFields.ts"

const { t } = labels({ ...repeatingFieldsLabels, ...lineItemsLabels })
export interface RowActions<M, Row extends { readonly id: string }> {
	readonly id: string
	readonly legend: string
	readonly description?: string | undefined
	readonly rows: readonly Row[]
	readonly noun: string
	readonly min?: number | undefined
	readonly max?: number | undefined
	readonly onAdd: M
	readonly onRemove: (id: string) => M
	readonly onMove?: ((id: string, to: number) => M) | undefined
	readonly disabled?: boolean | undefined
}

/** Structural actions are requests. Never change the row order until the owner accepts. */
export const rowLimits = (options: { readonly rows: readonly unknown[]; readonly min?: number | undefined; readonly max?: number | undefined; readonly disabled?: boolean | undefined }) => {
	const count = options.rows.length
	const min = options.min ?? 0
	const full = options.max !== undefined && count >= options.max
	return { count, min, full, add: !options.disabled && !full, remove: !options.disabled && count > min,
		move: (to: number) => !options.disabled && Number.isInteger(to) && to >= 0 && to < count }
}

export const rowWords = (h: LabelOwner, noun: string, count: number, max?: number) => ({
	status: max === undefined ? formatCount(count, noun, undefined, localeRead(h)?.locale) : t(h, "repeatingFields.countOfMax", { count, max }),
	add: t(h, "repeatingFields.addNoun", { noun }),
	remove: (i: number) => t(h, "repeatingFields.removePosition", { position: `${noun} ${i + 1}` }),
	move: (i: number, up: boolean) => t(h, up ? "lineItems.moveNameUp" : "lineItems.moveNameDown", { name: `${noun} ${i + 1}` }),
})
