import * as Native from "@effect/ui-native/Native"
import { dateProblem, isIsoDate } from "../dates/DateMath.ts"
import { DateFieldLogic, DateFieldMessage as Msg, datePattern, dateText } from "../DateField.core.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { segmentFieldLabels } from "../locale/en/segmentField.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(segmentFieldLabels)
export const DateField = Native.component(DateFieldLogic).make({
	view: (h, model) => {
		const props = h.props
		const locale = props.locale ?? localeRead(h)?.locale
		const locked = props.disabled || props.readOnly
		const invalid = isIsoDate(props.value) ? dateProblem(props.value, { min: props.min, max: props.max, unavailable: props.unavailable }, locale) : null
		return h.view.style({ gap: themeOf(h).space.xs }).children(
			TextField(h, { label: props.label, testID: props.id ?? props.name ?? "date", hideLabel: props.hideLabel, required: props.required,
				disabled: locked, description: props.description, error: props.error ?? model.problem ?? invalid ?? undefined, autoCorrect: false,
				hint: props.today && !props.value ? dateText(props.today, locale) : undefined,
				value: model.draft ?? dateText(props.value, locale), placeholder: datePattern(locale), returnKey: "done",
				onChange: (text) => Msg.Typed({ text }), onSubmit: Msg.Commit(), onBlur: Msg.Commit() }),
			!locked && !props.required && props.clearable !== false && props.value !== null && Button(h, { label: t(h, "segmentField.clear"),
				accessibilityLabel: t(h, "segmentField.clearLabel", { label: props.label }), emphasis: "ghost", onPress: Msg.Clear() }),
		)
	},
})
