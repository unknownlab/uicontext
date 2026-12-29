import * as Native from "@effect/ui-native/Native"
import { RecurrenceEditorLogic, RecurrenceEditorMessage as Msg } from "../RecurrenceEditor.core.ts"
import { scheduleControls } from "../RecurrenceControls.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { RecurrenceEditorEvents, RecurrenceEditorProps, Recurrence, Frequency, nextRuns, describeRecurrence, toCron, fromCron, weekdayMornings } from "../RecurrenceEditor.core.ts"
export const scheduleEditor = (button: typeof Button, input: typeof TextField) => Native.component(RecurrenceEditorLogic).make({
	view: (h, model) => {
		const props = h.props
		const { groups, summary, preview, runs, cron } = scheduleControls(h, props, model)
		const theme = themeOf(h)
		return h.view.prop("testID", props.id).prop("role", "group").prop("accessibilityLabel", props.label).style({ gap: theme.space.sm }).children(
			h.text.prop("role", "status").style({ ...theme.type.control, color: theme.color.fg }).children(summary),
			groups.map((group) => h.view.key(group.id).style({ gap: theme.space.xs }).children(
				h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(group.label),
				h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(group.choices.map(({ label, selected, message }) =>
					button(h, { label, accessibilityLabel: `${group.label}: ${label}`, size: "sm", emphasis: selected ? "solid" : "outline", onPress: message }, { selected }).key(label))))),
			cron && input(h, { label: cron.label, value: cron.value, error: cron.error, autoCorrect: false, autoCapitalize: "none",
				onChange: (text) => Msg.ChangedCron({ text }), onBlur: Msg.LeftCron(), onSubmit: Msg.LeftCron() }),
			h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(preview),
			h.text.style({ ...theme.type.body, color: theme.color.fg }).children(runs.join("\n")))
	},
})
export const RecurrenceEditor = scheduleEditor(Button, TextField)
