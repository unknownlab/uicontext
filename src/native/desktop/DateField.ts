import * as Native from "@effect/ui-native/Native"
import { DateFieldLogic, DateFieldMessage as Msg, datePattern, dateText } from "../../DateField.core.ts"
import { labels, localeRead } from "../../locale/labels.ts"
import { segmentFieldLabels } from "../../locale/en/segmentField.ts"
import { themeOf } from "../Theme.ts"
import { DesktopField } from "./TextField.ts"
import { DesktopButton } from "./Button.ts"

const { t } = labels(segmentFieldLabels)
export const DesktopDateField = Native.component(DateFieldLogic).make({
	view: (h, model) => {
		const p = h.props
		const locale = p.locale ?? localeRead(h)?.locale
		const theme = themeOf(h)
		const error = p.error ?? model.problem
		return h.view.style({ gap: theme.space.xs }).children(
			!p.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(p.label, p.required ? " *" : ""),
			h.view.style({ flexDirection: "row", gap: theme.space.sm }).children(
				DesktopField(h, { id: p.id ?? p.name ?? "date", label: p.label, value: model.draft ?? dateText(p.value, locale), placeholder: datePattern(locale),
					disabled: p.disabled, readOnly: p.readOnly, invalid: !!error, hint: error ?? p.description,
					onChange: (text) => Msg.Typed({ text }), onSubmit: Msg.Commit(), onFocus: (focused) => focused ? undefined : Msg.Commit(),
					onKey: (key) => {
						if (key === "Escape") return Msg.Cancel()
						if (key === "F4") return Msg.Open()
						if (key === "ArrowUp" || key === "ArrowDown") return Msg.Step({ days: key === "ArrowUp" ? 1 : -1 })
					},
				}).style({ flex: 1, minWidth: 0 }),
				!p.disabled && !p.readOnly && !p.required && p.clearable !== false && p.value !== null && DesktopButton(h, {
					label: t(h, "segmentField.clear"), emphasis: "ghost", onPress: Msg.Clear() }),
			),
			p.description !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(p.description),
			error !== null && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(error),
		)
	},
})
