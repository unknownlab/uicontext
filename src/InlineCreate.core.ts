import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { Outcome, outcomeFor } from "./domain/Outcome.ts"
import { Property } from "./domain/Record.ts"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

// Inline Create: add a record where it will live, without leaving the page. A sub-issue under its
// parent, a task under a project, a row under a group. Closed, it's one "Add …" button. Open, it's a
// small card: a title, an optional description, and a chip per field (status, priority, assignee)
// that starts from `values`, so a sub-issue inherits its parent's. Enter creates and keeps the card
// open with the same fields, ready for the next one; Mod+Shift+Enter creates and closes; Escape
// closes and keeps what was typed. The app creates the record and answers through `outcomes`; a
// refusal says why and offers the words back. The browser draws it in ./InlineCreate.ts, native in
// ./native/InlineCreate.ts.

export const InlineCreateProps = /* @__PURE__ */ Schema.Struct({
	/** the place records are added to, which keys the request ids: the parent's id */
	id: Schema.String,
	/** what the closed button says, and the card's name: "Add sub-issue" */
	label: Schema.String,
	/** what the empty title shows: "Sub-issue title" */
	placeholder: Schema.optional(Schema.String),
	/**
	 * a chip per field, in order: each picks one of its options. A field with `empty` can be left
	 * blank, and that's its first choice; one without always holds a value.
	 */
	fields: Schema.optional(Schema.Array(Property)),
	/** where the chips start: the parent's priority and assignee, the team's first status */
	values: Schema.optional(Schema.Record(Schema.String, Schema.NullOr(Schema.String))),
	/** offer a description under the title */
	describe: Schema.optional(Schema.Boolean),
	/** the app's answers to the requests, by `request` */
	outcomes: Schema.optional(Schema.Array(Outcome)),
	/** opens as a card, not a button: on a screen made for adding */
	open: Schema.optional(Schema.Boolean),
})
export type InlineCreateProps = typeof InlineCreateProps.Type

const Sent = /* @__PURE__ */ Schema.Struct({ request: Schema.String, title: Schema.String, description: Schema.String })

export const InlineCreateModel = /* @__PURE__ */ Schema.Struct({
	open: Schema.Boolean,
	title: Schema.String,
	description: Schema.String,
	/** the chips the reader changed, over `values` */
	picked: Schema.Record(Schema.String, Schema.NullOr(Schema.String)),
	/** records asked for so far: fresh request ids, and the title's focus after each */
	seq: Schema.Number,
	/** the last few requests, to put the words back if one is refused */
	sent: Schema.Array(Sent),
	/** refusals the reader has dealt with */
	dismissed: Schema.Array(Schema.String),
})
export type InlineCreateModel = typeof InlineCreateModel.Type

export const InlineCreateMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ClickedAdd: {},
	ChangedTitle: { title: Schema.String },
	ChangedDescription: { description: Schema.String },
	PickedValue: { key: Schema.String, value: Schema.String },
	/** create it; `close` ends adding, otherwise the card stays for the next one */
	Submitted: { close: Schema.Boolean },
	ClickedCancel: {},
	/** a refused record's words go back into the card */
	ClickedEditAgain: { request: Schema.String },
})
export type InlineCreateMessage = typeof InlineCreateMessage.Type

export const InlineCreateEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** create a record: `title` is trimmed and never empty; `values` holds every chip's value */
	RequestedCreate: { request: Schema.String, title: Schema.String, description: Schema.String, values: Schema.Record(Schema.String, Schema.NullOr(Schema.String)) },
})
export type InlineCreateEvents = typeof InlineCreateEvents.Type

/** The value a chip's "none" choice carries: no option uses it. */
export const NONE = "\u0000none"

/** Every chip's value now: what the reader picked, over where the chips started. */
export const valuesOf = (props: InlineCreateProps, model: InlineCreateModel): Readonly<Record<string, string | null>> => {
	const values: Record<string, string | null> = { ...props.values }
	for (const field of props.fields ?? []) values[field.key] = field.key in model.picked ? (model.picked[field.key] ?? null) : (values[field.key] ?? (field.empty === undefined ? (field.options?.[0]?.value ?? null) : null))
	return values
}

/** What a chip reads: the chosen option's label, or the field's empty words. */
export const chosenLabel = (field: Property, value: string | null) =>
	field.options?.find((o) => o.value === value)?.label ?? field.empty ?? field.label

/** The choices a chip offers: "none" first when the field may be blank. */
export const choicesOf = (field: Property) => [
	...(field.empty === undefined ? [] : [{ value: NONE, label: field.empty }]),
	...(field.options ?? []).map((o) => ({ value: o.value, label: o.label, ...(o.glyph === undefined ? {} : { glyph: o.glyph }) })),
]

/** The newest refused request still showing, with its reason. */
export const refusal = (props: InlineCreateProps, model: InlineCreateModel) => {
	for (const sent of [...model.sent].reverse()) {
		const outcome = outcomeFor(props.outcomes, sent.request)
		if (outcome?._tag === "Refused" && !model.dismissed.includes(sent.request)) return { request: sent.request, reason: outcome.reason }
	}
	return null
}

/** Opens as a card when the app asks for one. */
export const isOpen = (props: InlineCreateProps, model: InlineCreateModel) => model.open || props.open === true

const InlineCreateDefinition = /* @__PURE__ */ Component.define({
	name: "InlineCreate",
	props: InlineCreateProps,
	model: InlineCreateModel,
	message: InlineCreateMessage,
	events: InlineCreateEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const initialCreate = (): InlineCreateModel => ({ open: false, title: "", description: "", picked: {}, seq: 0, sent: [], dismissed: [] })

/** A menu or terminal action can outlive the option it was built for. */
export const pickField = (fields: readonly Property[] | undefined, picked: InlineCreateModel["picked"], key: string, value: string) => {
	const field = fields?.find((item) => item.key === key)
	if (!field || !choicesOf(field).some((option) => option.value === value)) return picked
	return { ...picked, [key]: value === NONE ? null : value }
}

/** Keep one model per parent. Requests may be answered in a different order than they were sent. */
export const createStep = (props: InlineCreateProps, model: InlineCreateModel, message: InlineCreateMessage): { model: InlineCreateModel; event?: InlineCreateEvents } => {
	const change = (patch: Partial<InlineCreateModel>) => ({ model: { ...model, ...patch } })
	if (message._tag === "ClickedAdd") return change({ open: true })
	if (message._tag === "ClickedEditAgain") {
		const { request } = message
		const sent = model.sent.find((s) => s.request === request)
		if (!sent || refusal(props, model)?.request !== request) return { model }
		return change({ open: true, title: sent.title, description: sent.description, dismissed: [...model.dismissed.slice(-9), request] })
	}
	if (!isOpen(props, model)) return { model }
	if (message._tag === "ClickedCancel") return change({ open: false })
	if (message._tag === "ChangedTitle") return change({ title: message.title })
	if (message._tag === "ChangedDescription") return change({ description: message.description })
	if (message._tag === "PickedValue") return change({ picked: pickField(props.fields, model.picked, message.key, message.value) })
	const title = model.title.trim()
	if (!title) return message.close ? change({ open: false }) : { model }
	const request = `${props.id}:create:${model.seq + 1}`
	const description = model.description.trim()
	return {
		...change({ open: !message.close, title: "", description: "", seq: model.seq + 1, sent: [...model.sent.slice(-9), { request, title, description }] }),
		event: InlineCreateEvents.RequestedCreate({ request, title, description, values: valuesOf(props, model) }),
	}
}

export const InlineCreateLogic = InlineCreateDefinition.logic({
	init: initialCreate,
	update: ($, message) => {
		const { model, event } = createStep($.props, $.model, message)
		return event ? $.evolve(model).emit(event) : model
	},
})
