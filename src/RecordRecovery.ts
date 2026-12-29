import type { DraftCard } from "./domain/Drafts.ts"
import { daysLeft, KEEP_DAYS, restorable, type TrashEntry } from "./domain/Trash.ts"
import { countLabel, type LabelOwner, labels } from "./locale/labels.ts"
import { draftListLabels } from "./locale/en/draftList.ts"
import { trashListLabels } from "./locale/en/trashList.ts"

const draft = labels(draftListLabels).t
const trash = labels(trashListLabels).t

export interface DraftListOptions<M> {
	readonly label: string
	readonly drafts: readonly DraftCard[]
	readonly onOpen: (id: string) => M
	readonly onDiscard: (id: string) => M
}
export interface TrashListOptions<M> {
	readonly label: string
	readonly entries: readonly TrashEntry[]
	readonly now: string
	readonly keepDays?: number | null | undefined
	readonly onOpen?: ((id: string) => M) | undefined
	readonly onRestore: (id: string) => M
	readonly restoreLabel?: string | undefined
	readonly onDelete?: ((id: string) => M) | undefined
}

/** Each action keeps the record ID, never the position after expiry or a live update. */
export interface RecoveryRow<M> {
	readonly id: string
	readonly name: string
	readonly glyph?: DraftCard["glyph"]
	readonly detail: string
	readonly urgent?: boolean
	readonly actions: readonly {
		readonly kind: "open" | "discard" | "restore" | "delete"
		readonly label: string
		readonly name: string
		readonly activate: () => M
	}[]
}

export const draftRows = <M>(h: LabelOwner, options: DraftListOptions<M>): readonly RecoveryRow<M>[] =>
	options.drafts.map(({ id, heading, preview, glyph, meta }) => {
		const name = heading ?? draft(h, "draftList.untitled")
		return { id, name, glyph, detail: [meta, preview].filter(Boolean).join(" · "), actions: [
			{ kind: "open", label: name, name: draft(h, "draftList.open", { name }), activate: () => options.onOpen(id) },
			{ kind: "discard", label: draft(h, "draftList.discardShort"), name: draft(h, "draftList.discard", { name }), activate: () => options.onDiscard(id) },
		] }
	})

export const trashRows = <M>(h: LabelOwner, options: TrashListOptions<M>): readonly RecoveryRow<M>[] => {
	const { now, keepDays = KEEP_DAYS, onOpen, onDelete, restoreLabel } = options
	return restorable(options.entries, now, keepDays).map(({ id, heading, at, glyph, meta }) => {
		const name = heading ?? trash(h, "trashList.untitled")
		const left = keepDays === null ? null : daysLeft(at, now, keepDays)
		const remaining = left === null ? "" : trash(h, "trashList.left", { days: countLabel(h, left, "day") })
		return { id, name, glyph, detail: [remaining, meta].filter(Boolean).join(" · "), urgent: left === 1, actions: [
			...(onOpen ? [{ kind: "open" as const, label: name, name: trash(h, "trashList.open", { name }), activate: () => onOpen(id) }] : []),
			{ kind: "restore", label: restoreLabel ?? trash(h, "trashList.restore"), name: restoreLabel === undefined ? trash(h, "trashList.restoreNamed", { name }) : `${restoreLabel} ${name}`, activate: () => options.onRestore(id) },
			...(onDelete ? [{ kind: "delete" as const, label: trash(h, "trashList.deleteForever"), name: trash(h, "trashList.deleteNamed", { name }), activate: () => onDelete(id) }] : []),
		] }
	})
}
