import type { OpenTui } from "@effect/ui-opentui"
import { type MoreOptions, moreState } from "../domain/More.ts"
import { type LabelOwner } from "../locale/labels.ts"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export const moreItem = <M>(owner: LabelOwner, options: MoreOptions<M> & { readonly id: string; readonly y: number }) => {
	const { all, loading, label, busyLabel, status } = moreState(owner, options)
	return { id: options.id, x: 0, y: options.y, label: loading ? busyLabel : label, status, all, disabled: all || loading, onPress: options.onMore }
}
export const ShowMore = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: Action<M> & { readonly status: string; readonly all: boolean }) =>
	h.box.style({ flexDirection: "column" }).children(h.text.children(item.status), !item.all && actionRow(h, at, item, `[${item.label}]`))
