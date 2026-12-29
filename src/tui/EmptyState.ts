import type { OpenTui } from "@effect/ui-opentui"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** No implicit default action: the caller distinguishes an empty dataset from a failed search. */
export const emptyItems = <M>(options: {
	readonly title: string
	readonly hint?: string | undefined
	readonly actions?: readonly Omit<Action<M>, "x" | "y">[]
}) => ({ ...options, items: (options.actions ?? []).map((action, y) => ({ ...action, x: 0, y })) })

export const EmptyState = <M>(h: OpenTui.H<M>, at: Cursor<M>, state: ReturnType<typeof emptyItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		h.text.style({ fg: tone.fg }).children(state.title),
		state.hint !== undefined && h.text.style({ fg: tone.muted }).children(state.hint),
		actionStrip(h, at, state.items, (item) => actionRow(h, at, item, item.label), visible),
	)
