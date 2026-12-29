import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

export const InlineEditProps = /* @__PURE__ */ Schema.Struct({
	value: Schema.String,
	/** what the text is, for the button and the input: "Project name" */
	label: Schema.String,
	/** shown, quieter, while the value is empty: "Untitled" */
	placeholder: Schema.optional(Schema.String),
	/** saves empty text too */
	allowEmpty: Schema.optional(Schema.Boolean),
	/** the most characters */
	maxLength: Schema.optional(Schema.Number),
	/** how big the text reads: a heading or body text; body by default */
	size: Schema.optional(Schema.Literals(["body", "title"])),
	disabled: Schema.optional(Schema.Boolean),
})
export type InlineEditProps = typeof InlineEditProps.Type

export const InlineEditEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** the new text, trimmed, when it changed */
	Committed: { value: Schema.String },
})

export const InlineEditMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ClickedText: {},
	UpdatedDraft: { value: Schema.String },
	PressedKey: { key: Schema.String },
	Blurred: {},
})

const State = /* @__PURE__ */ Schema.Struct({ editing: Schema.Boolean, draft: Schema.String })
export type InlineState = typeof State.Type
export const idleEdit: InlineState = { editing: false, draft: "" }

/** An Enter followed by blur must only commit once. Escape always discards the draft. */
export const editStep = (props: InlineEditProps, state: InlineState, message: typeof InlineEditMessage.Type): { state: InlineState; commit?: string } => {
	if (props.disabled) return { state: idleEdit }
	if (message._tag === "ClickedText") return { state: { editing: true, draft: props.value } }
	if (!state.editing) return { state }
	if (message._tag === "UpdatedDraft") {
		const limit = props.maxLength
		const draft = limit === undefined || limit < 0 ? message.value : Array.from(message.value).slice(0, limit).join("")
		return { state: { editing: true, draft } }
	}
	if (message._tag === "PressedKey" && message.key !== "Enter") return { state: message.key === "Escape" ? idleEdit : state }
	const value = state.draft.trim()
	return value === props.value || (!value && !props.allowEmpty) ? { state: idleEdit } : { state: idleEdit, commit: value }
}

const definition = /* @__PURE__ */ Component.define({ name: "InlineEdit", props: InlineEditProps, model: State,
	message: InlineEditMessage, events: InlineEditEvents, reads: { locale: localeSource, theme: themeSource } })
export const InlineEditLogic = /* @__PURE__ */ definition.logic({
	init: () => idleEdit,
	update: ($, message) => {
		const { state, commit } = editStep($.props, $.model, message)
		const next = $.set(state)
		return commit === undefined ? next : next.emit(InlineEditEvents.Committed({ value: commit }))
	},
})
