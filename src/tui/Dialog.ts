import type { OpenTui } from "@effect/ui-opentui"
import { labels } from "../locale/labels.ts"
import { dialogLabels } from "../locale/en/dialog.ts"
import { type Action, actionKeys, actionRow, actionStrip, cursor, type Focus, point, start } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(dialogLabels)

/** Save the caller's Focus separately for each nested dialog. Cancel is the initial target. */
export const dialogFocus = (id: string) => point(start(id), id, "cancel")
export const dialogItems = <M>(options: {
	readonly id: string
	readonly title: string
	readonly description?: string
	readonly alert?: boolean
	readonly busy?: boolean
	readonly cancelLabel?: string
	readonly onCancel: M
	readonly confirm?: { readonly label: string; readonly onPress: M; readonly disabled?: boolean }
}) => {
	const items: Action<M>[] = [{ id: "cancel", x: 0, y: 0, label: options.cancelLabel ?? "", disabled: !!options.busy, onPress: options.onCancel }]
	if (options.confirm) items.push({ ...options.confirm, id: "confirm", x: 0, y: 1, disabled: !!options.busy || !!options.confirm.disabled })
	return { ...options, items }
}

/** Use instead of the underlying pane's subscriptions, never alongside them. */
export const dialogKeys = <M>(list: ReturnType<typeof dialogItems<M>>, focus: Focus, move: (next: Focus) => M) =>
	actionKeys([{ id: list.id, x: 0, y: 0, items: list.items }], focus, (next) => next.level === "block" && !list.busy ? list.onCancel : move(next),
		list.busy ? undefined : list.onCancel)

export const Dialog = <M, R = never>(h: OpenTui.H<M>, list: ReturnType<typeof dialogItems<M>>, focus: Focus, move: (next: Focus) => M,
	visible: number, children?: OpenTui.NoTextInput<M, R>) => {
	const at = cursor(list.id, focus, move)
	return h.box.key(list.id).style({ border: true, borderColor: list.alert ? tone.danger : tone.accent, flexDirection: "column", minWidth: 0, minHeight: 0 })
		.title(list.title).children(
			list.description !== undefined && h.text.style({ fg: tone.fg }).children(list.description), children,
			actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label || t(h, "dialog.cancel")), visible),
		)
}
