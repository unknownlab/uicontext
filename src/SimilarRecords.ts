import { similarListLabels } from "./locale/en/similarList.ts"
import { type LabelOwner, labels } from "./locale/labels.ts"

const { t } = labels(similarListLabels)
export interface SimilarItem {
	readonly id: string
	readonly key: string
	readonly title: string
	/** From 0 to 1; the owner supplies the ranking. */
	readonly score: number
	readonly closed?: boolean | undefined
}
export interface SimilarListOptions<M> {
	readonly items: readonly SimilarItem[]
	readonly heading?: string | undefined
	readonly onOpen: (id: string) => M
	readonly onMark?: ((id: string) => M) | undefined
}

export const similarityNote = (h: LabelOwner, item: SimilarItem) => t(h, item.closed ? "similarList.alikeClosed" : "similarList.alike", { percent: Math.round(item.score * 100) })

/** Ranking and the final duplicate decision stay with the owner. Never mark on open. */
export const similarRows = <M>(h: LabelOwner, options: SimilarListOptions<M>) => {
	const { onOpen, onMark } = options
	const rows = options.items.map((item) => {
		const name = `${item.key} ${item.title}`
		const detail = similarityNote(h, item)
		return { id: item.id, name, detail, actions: [
			{ kind: "open" as const, name: `${name}, ${detail}`, label: name, activate: () => onOpen(item.id) },
			...(onMark ? [{ kind: "mark" as const, label: t(h, "similarList.markDuplicate"), name: t(h, "similarList.markDuplicateOf", { key: item.key }), activate: () => onMark(item.id) }] : []),
		] }
	})
	return { label: options.heading ?? t(h, "similarList.heading"), rows }
}
