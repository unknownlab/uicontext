import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { addDays, isIsoDate, parseDate } from "./dates/DateMath.ts"
import { DateFieldProps, SegmentFieldEvents, fieldPattern, problemOf } from "./dates/SegmentField.core.ts"
import { display, draftOf, segmentsOf } from "./dates/Segments.ts"
import { localeSource } from "./locale/key.ts"
import { withLocale } from "./locale/defaults.ts"
import { themeSource } from "./theme/key.ts"

export { DateFieldProps, SegmentFieldEvents as DateFieldEvents }
export const datePattern = (locale?: string) => fieldPattern("date", locale, false)
export const dateText = (value: string | null, locale?: string) => {
	if (!isIsoDate(value)) return ""
	const draft = draftOf("date", value)
	return segmentsOf("date", locale, false).map((part) => part.kind === "literal" ? part.text : display(part.kind, draft, "", ["", ""])).join("")
}

/** Empty and malformed input are distinct. Never turn a failed paste into a clear. */
export const dateEntry = (text: string, props: DateFieldProps) => {
	const value = parseDate(text, props)
	const problem = value === null && text.trim() !== "" ? `Enter a full date, like ${datePattern(props.locale)}.`
		: problemOf("date", draftOf("date", value), props)
	return { value, problem }
}

export const DateFieldMessage = /* @__PURE__ */ UiSchema.TaggedEnum({ Typed: { text: Schema.String }, Cancel: {}, Commit: {}, Clear: {}, Step: { days: Schema.Int }, Open: {} })
const clean = { draft: null, problem: null }
const definition = /* @__PURE__ */ Component.define({
	name: "DateField", props: DateFieldProps, message: DateFieldMessage, events: SegmentFieldEvents,
	model: Schema.Struct({ draft: Schema.NullOr(Schema.String), problem: Schema.NullOr(Schema.String) }),
	reads: { locale: localeSource, theme: themeSource },
})

/** One native editor owns selection, composition and paste. The owner only sees valid days. */
export const DateFieldLogic = definition.logic({
	init: () => clean,
	onPropsChange: (p, before) => p.disabled || p.readOnly || p.value !== before.value || p.locale !== before.locale ? DateFieldMessage.Cancel() : undefined,
	update: ($, message) => {
		const props = withLocale($, $.props)
		if (message._tag === "Cancel" || props.disabled || props.readOnly) return clean
		if (message._tag === "Open") return $.emit(SegmentFieldEvents.RequestedOpen())
		if (message._tag === "Typed") return $.set({ draft: message.text, problem: null })
		if (message._tag === "Clear" && (props.required || props.clearable === false)) return $.model
		if (message._tag === "Commit" && $.model.draft === null) return $.model
		let text = message._tag === "Clear" ? "" : $.model.draft ?? props.value ?? ""
		if (message._tag === "Step") {
			const day = parseDate(text, props)
			if (day !== null) text = addDays(day, message.days)
			else if (props.today && !text.trim()) text = props.today
			else return $.model
		}
		const { value, problem } = dateEntry(text, props)
		if (problem !== null) return $.evolve({ problem })
		return value === props.value ? clean : $.set(clean).emit(SegmentFieldEvents.Committed({ value }))
	},
})
