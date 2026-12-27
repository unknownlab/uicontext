import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"
import { Glyph } from "./domain/Glyph.ts"

export const MultiSelectOption = /* @__PURE__ */ Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	/** a mark before the label, in the list and on the chip: a face, a color, a status */
	glyph: Schema.optional(Glyph),
	/** a quieter second line in the list: an email, a region's city */
	description: Schema.optional(Schema.String),
	/** shown but can't be picked: a seat that's full, a region that's down */
	disabled: Schema.optional(Schema.Boolean),
})
export type MultiSelectOption = typeof MultiSelectOption.Type

export const MultiSelectProps = /* @__PURE__ */ Schema.Struct({
	/** What's picked: "Assignees", "Regions". */
	label: Schema.String,
	options: Schema.Array(MultiSelectOption),
	/** The picked values, in the order picked. The caller keeps them and stores what `RequestedChange` asks for. */
	selected: Schema.Array(Schema.String),
	placeholder: Schema.optional(Schema.String),
	/** A line under the field. */
	description: Schema.optional(Schema.String),
	/** The most that can be picked; the count shows under the field. */
	max: Schema.optional(Schema.Number),
	disabled: Schema.optional(Schema.Boolean),
	/** Submits each value under this form field name. */
	name: Schema.optional(Schema.String),
})
export type MultiSelectProps = typeof MultiSelectProps.Type

export const MultiSelectEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The values asked for, all of them: store them and pass them back as `selected`. */
	RequestedChange: { selected: Schema.Array(Schema.String) },
})

export const MultiSelectMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedOpenList: {},
	RequestedCloseList: {},
	RequestedText: { text: Schema.String },
	Picked: { selected: Schema.Array(Schema.String) },
})

/** The options whose label or description holds `text`, ignoring case and accents. */
export const matchOptions = (options: ReadonlyArray<MultiSelectOption>, text: string): ReadonlyArray<MultiSelectOption> => {
	const fold = (s: string) => s.normalize("NFD").replaceAll(/\p{M}/gu, "").toLowerCase()
	const typed = fold(text.trim())
	if (typed === "") return options
	return options.filter((o) => fold(o.label).includes(typed) || (o.description !== undefined && fold(o.description).includes(typed)))
}

/**
 * What a pick asks for: `next` from the list, kept within `max` and to known, enabled options. A
 * pick past `max` is refused with a reason; an unpick always goes through.
 */
export const nextSelected = (props: MultiSelectProps, next: ReadonlyArray<string>): { readonly selected: ReadonlyArray<string>; readonly error: string | null } => {
	const known = new Map(props.options.map((o) => [o.value, o]))
	const kept = [...new Set(next)].filter((v) => known.has(v) && (props.selected.includes(v) || known.get(v)?.disabled !== true))
	if (props.max !== undefined && kept.length > props.max && kept.length > props.selected.length) {
		return { selected: props.selected, error: `You can pick ${props.max} at most. Remove one first.` }
	}
	return { selected: kept, error: null }
}

const MultiSelectDefinition = /* @__PURE__ */ Component.define({
	name: "MultiSelect",
	props: MultiSelectProps,
	model: Schema.Struct({ open: Schema.Boolean, text: Schema.String, error: Schema.NullOr(Schema.String) }),
	message: MultiSelectMessage,
	events: MultiSelectEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const MultiSelectLogic = MultiSelectDefinition.logic({
	init: () => ({ open: false, text: "", error: null }),
	update: {
		RequestedOpenList: ($) => ($.props.disabled === true ? $.model : $.evolve({ open: true })),
		// a refusal stays under the field after the list closes, until the next keystroke or pick
		RequestedCloseList: ($) => $.evolve({ open: false, text: "" }),
		RequestedText: ($, { text }) => (text === $.model.text ? $.model : $.evolve({ text, error: text === "" ? $.model.error : null })),
		Picked: ($, { selected }) => {
			if ($.props.disabled) return $.model
			const { selected: next, error } = nextSelected($.props, selected)
			if (error !== null) return $.evolve({ error })
			const same = next.length === $.props.selected.length && next.every((v, i) => v === $.props.selected[i])
			return same ? $.evolve({ error: null }) : $.evolve({ error: null }).emit(MultiSelectEvents.RequestedChange({ selected: next }))
		},
	},
})
