import * as Native from "@effect/ui-native/Native"
import { TriageActionsLogic, TriageActionsMessage as Msg } from "../../TriageActions.core.ts"
import { triagePanel } from "../../TriageControls.ts"
import { labels } from "../../locale/labels.ts"
import { triageActionsLabels } from "../../locale/en/triageActions.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopCheckbox } from "./Checkbox.ts"
import { recordChips } from "./RecordChips.ts"
import { DesktopSnoozePicker } from "./SnoozePicker.ts"
import { DesktopField } from "./TextField.ts"

export { TriageActionsEvents, TriageActionsProps, TriagePanel } from "../../TriageActions.core.ts"
export { triageBindings } from "../../TriageControls.ts"
const { t } = labels(triageActionsLabels)

/** An in-flow decision pane. The app owns the active issue, panel, original search and write. */
export const DesktopTriageActions = Native.component(TriageActionsLogic).make({
	view: (h, model) => {
		const props = h.props
		const { space, type, color } = themeOf(h)
		const { title, actions, decision, comparison, snooze, cancel, another, unsnooze } = triagePanel(h, props, model)
		const close = Msg.ChangedOpen({ open: false })
		const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.sm } as const
		const confirm = decision?.confirm ?? comparison?.confirm
		const busy = !!props.busy
		if (props.open == null) return h.view.prop("role", "group").prop("accessibilityLabel", title).style(row).children(
			actions.map(({ action, label }) => DesktopButton(h, { label, disabled: busy, testID: `triage-${action}`, onPress: Msg.PressedAction({ action }) }).key(action)))
		return h.view.prop("role", "group").prop("accessibilityLabel", title).style({ gap: space.sm }).children(
			h.text.prop("role", "heading").style({ ...type.control, color: color.fg }).children(title),
			decision && h.view.key(props.open).style({ gap: space.sm }).children(
				DesktopField(h, { id: "triage-note", value: model.note, label: decision.note, placeholder: decision.note, disabled: busy,
					onChange: (text) => Msg.EditedNote({ text }), onKey: (key) => key === "Escape" ? close : undefined }).prop("multiline", true),
				recordChips(h, t(h, "triageActions.fields"), decision.fields, decision.values, (key, value) => Msg.PickedValue({ key, value }), busy),
				DesktopCheckbox(h, { checked: decision.subscribed, label: decision.follow, disabled: busy, onToggle: (on) => Msg.ToggledSubscribe({ on }) })),
			comparison && h.view.key(comparison.id).style({ gap: space.sm }).children(
				h.text.style({ ...type.body, color: color.fg }).children(comparison.current),
				h.text.style({ ...type.control, color: color.fg }).children(comparison.original),
				h.text.style({ ...type.meta, color: color.muted }).children(comparison.hint)),
			snooze && !busy && DesktopSnoozePicker(h, { ...snooze, id: "triage-snooze", autoFocus: true, onClose: close, onText: (text) => Msg.TypedSnooze({ text }), onChange: (until) => Msg.PickedSnooze({ until }) }),
			h.view.style(row).children(
				DesktopButton(h, { label: cancel, onPress: close, emphasis: "ghost" }),
				another !== null && DesktopButton(h, { label: another, disabled: busy, onPress: Msg.PressedAction({ action: "duplicate" }) }),
				unsnooze !== null && DesktopButton(h, { label: unsnooze, disabled: busy, onPress: Msg.PressedUnsnooze() }),
				confirm !== undefined && DesktopButton(h, { label: confirm, testID: "triage-confirm", tone: "primary", busy, onPress: Msg.PressedConfirm() })
					.key(comparison?.id ?? props.open)))
	},
})
