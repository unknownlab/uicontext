import type { OpenTui } from "@effect/ui-opentui"
import { type ErrorOptions, type LeaveOptions, leavePrompt, type SaveOptions, saveActions } from "../forms/FormLayout.core.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** When leave is pending, replace the owner's layout with this block and bind Escape to stay. */
export const formLayoutItems = <M>(options: SaveOptions<M> & ErrorOptions<M> & { readonly leave?: LeaveOptions<M> }) => {
	const state = saveActions(options)
	const leave = options.leave?.open && !state.busy ? options.leave : undefined
	const items: Action<M>[] = []
	if (leave) {
		items.push({ id: "stay", x: 0, y: 0, label: "", onPress: leave.onStay }, { id: "leave", x: 0, y: 1, label: "", onPress: leave.onLeave })
	} else {
		for (const { path, label, message } of options.errors) items.push({ id: `error:${path}:${items.length}`, label: `${label}: ${message}`, x: 0, y: items.length,
			disabled: state.busy, activate: () => options.onField(path) })
		for (const button of state.buttons) items.push({ id: button.id, x: 0, y: items.length, label: "", disabled: state.busy, onPress: button.message })
	}
	return { items, state, leave, formError: options.formError, back: leave?.onStay }
}

export const FormLayout = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof formLayoutItems<M>>, visible: number, children: OpenTui.NoTextInput<M, R>) => {
	const prompt = list.leave && leavePrompt(h, list.leave)
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		prompt ? h.text.style({ fg: tone.accent }).children(`${prompt.title} ${prompt.description}`) : children,
		!prompt && list.formError !== undefined && h.text.style({ fg: tone.accent }).children(list.formError),
		!prompt && list.state.visible && h.text.style({ fg: tone.muted }).children(list.state.status(h)),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, prompt ? item.id === "stay" ? prompt.cancelLabel : prompt.confirmLabel
			: list.state.buttons.find((button) => button.id === item.id)?.label(h) ?? item.label), visible),
	)
}
