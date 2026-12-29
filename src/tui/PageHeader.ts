import type { OpenTui } from "@effect/ui-opentui"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export const pageHeaderItems = <M>(options: {
	readonly title: string
	readonly description?: string
	readonly back?: { readonly label: string; readonly onPress: M }
	readonly actions?: readonly Omit<Action<M>, "x" | "y">[]
}) => {
	const actions = options.actions?.map((item) => ({ ...item, id: `action:${item.id}` })) ?? []
	const items: Action<M>[] = [...(options.back ? [{ ...options.back, id: "back" }] : []), ...actions].map((item, y) => ({ ...item, x: 0, y }))
	return { items, options }
}

/** Reserve lines for actions even if the heading or description is longer than the pane. */
export const PageHeader = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof pageHeaderItems<M>>, height: number) => {
	const { title, description } = list.options
	const detail = description !== undefined && height > (list.items.length ? 2 : 1)
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		(height > 1 || !list.items.length) && h.text.style({ fg: tone.accent, wrapMode: "none", truncate: true, height: 1 }).children(title),
		detail && h.text.style({ fg: tone.muted, wrapMode: "none", truncate: true, height: 1 }).children(description),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), Math.max(1, height - (detail ? 2 : 1))))
}
