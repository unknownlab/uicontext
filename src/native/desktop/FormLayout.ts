import type * as Native from "@effect/ui-native/Native"
import { type ErrorOptions, type LeaveOptions, leavePrompt, type SaveOptions, saveActions } from "../../forms/FormLayout.core.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopConfirmDialog } from "./Dialog.ts"

export { FormSection as DesktopFormSection } from "../FormLayout.ts"

/** Put the save bar and pending-navigation dialog outside the scroll viewport. */
export const DesktopFormBody = <M, R = never>(h: Native.H<M>, children: Native.NoTextInput<M, R>) => {
	const theme = themeOf(h)
	return h.scroll.style({ flexGrow: 1, flexShrink: 1, minHeight: 0 }).contentContainerStyle({ padding: theme.space.md, gap: theme.space.lg }).children(children)
}

export const DesktopErrorSummary = <M>(h: Native.H<M>, options: ErrorOptions<M>) => {
	if (!options.errors.length && !options.formError) return null
	const theme = themeOf(h)
	return h.view.prop("accessibilityLiveRegion", "polite").style({ gap: theme.space.xs, alignItems: "flex-start" }).children(
		options.formError !== undefined && h.text.prop("role", "alert").style({ ...theme.type.body, color: theme.color.danger }).children(options.formError),
		options.errors.map(({ path, label, message }, i) => DesktopButton(h, { label: `${label}: ${message}`, tone: "danger", emphasis: "ghost",
			onPress: options.onField(path) }).key(`${path}:${i}`)),
	)
}

export const DesktopSaveBar = <M>(h: Native.H<M>, options: SaveOptions<M>) => {
	const state = saveActions(options)
	if (!state.visible) return null
	const theme = themeOf(h)
	return h.view.style({ flexDirection: "row", flexWrap: "wrap", alignItems: "center", padding: theme.space.sm, gap: theme.space.sm, backgroundColor: theme.color.panel }).children(
		h.text.prop("role", state.failed ? "alert" : "status").style({ ...theme.type.control, flexGrow: 1, flexShrink: 1, color: state.failed ? theme.color.danger : theme.color.fg }).children(state.status(h)),
		state.buttons.map((button) => DesktopButton(h, { label: button.label(h), busyLabel: button.label(h), disabled: state.busy, busy: state.busy && button.id === "save",
			onPress: button.message, tone: button.id === "save" ? "primary" : "neutral" }).key(button.id)),
	)
}

export const DesktopLeaveDialog = <M>(h: Native.H<M>, options: LeaveOptions<M>) => DesktopConfirmDialog(h, leavePrompt(h, options))
