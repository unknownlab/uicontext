import type { OpenTui } from "@effect/ui-opentui"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { type BadgeTone } from "./Badge.ts"
import { Status } from "./Status.ts"
import { tone } from "./tone.ts"

export const alertItems = <M>(options: {
	readonly title?: string
	readonly text: string
	readonly tone?: BadgeTone
	readonly action?: { readonly label: string; readonly onPress: M; readonly busy?: boolean }
}) => {
	const items: Action<M>[] = options.action ? [{ ...options.action, x: 0, y: 0, id: "recover", disabled: !!options.action.busy }] : []
	return { options, items }
}

export const Alert = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof alertItems<M>>) => {
	const { title, text, action } = list.options
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		Status(h, { label: title || text, tone: list.options.tone ?? "neutral" }),
		!!title && h.text.style({ fg: tone.fg }).children(text),
		list.items.map((item) => actionRow(h, at, item, action?.busy ? `${item.label}…` : item.label)),
	)
}
