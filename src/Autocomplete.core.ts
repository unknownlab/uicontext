import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

export const AutocompleteSuggestion = /* @__PURE__ */ Schema.Struct({
	value: Schema.String,
	/** what goes in the field when picked */
	label: Schema.String,
	/** a quieter line: "Portugal", "3 open roles" */
	description: Schema.optional(Schema.String),
})
export type AutocompleteSuggestion = typeof AutocompleteSuggestion.Type

export const AutocompleteProps = /* @__PURE__ */ Schema.Struct({
	/** names the field; shown above it unless `hideLabel` */
	label: Schema.String,
	hideLabel: Schema.optional(Schema.Boolean),
	value: Schema.String,
	suggestions: Schema.Array(AutocompleteSuggestion),
	/** the app filters: the list shows `suggestions` as given, for a lookup as the text changes */
	remote: Schema.optional(Schema.Boolean),
	/** the app is still looking: "Looking…" shows in the list */
	loading: Schema.optional(Schema.Boolean),
	placeholder: Schema.optional(Schema.String),
	/** submits the text under this name */
	name: Schema.optional(Schema.String),
	/** the browser's own autofill hint: "address-level2" for a city */
	autocomplete: Schema.optional(Schema.String),
	/** what the list says when nothing matches; "No suggestions" by default */
	empty: Schema.optional(Schema.String),
	disabled: Schema.optional(Schema.Boolean),
})
export type AutocompleteProps = typeof AutocompleteProps.Type

export const AutocompleteEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the text, typed or filled in by a suggestion */
	RequestedChange: { value: Schema.String },
})
export const AutocompleteMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	Opened: {}, Closed: {}, Updated: { value: Schema.String, reveal: Schema.optional(Schema.Boolean) }, Picked: { id: Schema.String },
})

/** The label split around the first place the text appears, case ignored, for drawing the match bold. */
export const splitMatch = (label: string, text: string): readonly [string, string, string] => {
	const query = text.trim()
	const at = query === "" ? -1 : label.toLocaleLowerCase().indexOf(query.toLocaleLowerCase())
	return at === -1 ? [label, "", ""] : [label.slice(0, at), label.slice(at, at + query.length), label.slice(at + query.length)]
}

const fold = (text: string) => text.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase()
export const matchesText = (suggestion: AutocompleteSuggestion, text: string) => fold(suggestion.label).includes(fold(text.trim()))

const definition = /* @__PURE__ */ Component.define({
	name: "Autocomplete", props: AutocompleteProps, model: Schema.Struct({ open: Schema.Boolean }), message: AutocompleteMessage,
	events: AutocompleteEvents, reads: { locale: localeSource, theme: themeSource },
})

export const AutocompleteLogic = definition.logic({
	init: () => ({ open: false }),
	update: {
		Opened: ($) => $.props.disabled ? $.model : $.evolve({ open: true }),
		Closed: ($) => $.evolve({ open: false }),
		Updated: ($, { value, reveal }) => $.props.disabled ? $.model : $.evolve({ open: reveal || $.model.open }).emit(AutocompleteEvents.RequestedChange({ value })),
		Picked: ($, { id }) => {
			const p = $.props
			const item = p.suggestions.find((entry) => entry.value === id)
			if (!$.model.open || p.disabled || p.loading || !item || (!p.remote && !matchesText(item, p.value))) return $.model
			return $.evolve({ open: false }).emit(AutocompleteEvents.RequestedChange({ value: item.label }))
		},
	},
})
