import type { OpenTui } from "@effect/ui-opentui"
import type { LabelOwner } from "../locale/labels.ts"
import { type SimilarListOptions, similarRows } from "../SimilarRecords.ts"
import type { Cursor } from "./Actions.ts"
import { recoveryItems, RecoveryList } from "./RecordRecovery.ts"

export type { SimilarItem, SimilarListOptions } from "../SimilarRecords.ts"

export const similarItems = <M>(h: LabelOwner, options: SimilarListOptions<M>) => {
	const { label, rows } = similarRows(h, options)
	return recoveryItems(label, rows)
}

export const SimilarList = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof similarItems<M>>, height: number) =>
	list.rows.length ? RecoveryList(h, at, list, height) : h.box
