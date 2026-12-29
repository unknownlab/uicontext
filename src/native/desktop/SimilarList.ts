import type * as Native from "@effect/ui-native/Native"
import { type SimilarListOptions, similarRows } from "../../SimilarRecords.ts"
import { themeOf } from "../Theme.ts"
import { recoveryList } from "./RecordRecovery.ts"

export type { SimilarItem, SimilarListOptions } from "../../SimilarRecords.ts"

export const DesktopSimilarList = <M>(h: Native.H<M>, options: SimilarListOptions<M>) => {
	if (!options.items.length) return h.view
	const { type, color } = themeOf(h)
	const { label, rows } = similarRows(h, options)
	return h.view.children(h.text.prop("role", "heading").style({ ...type.control, color: color.fg }).children(label), recoveryList(h, label, rows))
}
