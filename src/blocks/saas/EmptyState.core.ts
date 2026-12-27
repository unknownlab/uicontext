import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"

export const EmptyAction = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** follow a link instead of asking the app */
	href: Schema.optional(Schema.String),
	primary: Schema.optional(Schema.Boolean),
	icon: Schema.optional(Schema.Literals(["plus", "folder", "search", "x", "refresh", "arrowRight"])),
})
export type EmptyAction = typeof EmptyAction.Type

export const EmptyStateProps = /* @__PURE__ */ Schema.Struct({
	kind: Schema.Literals(["first-run", "no-results", "filtered", "done"]),
	title: Schema.String,
	hint: Schema.String,
	actions: Schema.optional(Schema.Array(EmptyAction)),
	/** no results: a spelling to try, offered as a link */
	suggestion: Schema.optional(Schema.String),
	icon: Schema.optional(Schema.Literals(["folder", "search", "inbox", "check", "file", "users", "receipt"])),
})
export type EmptyStateProps = typeof EmptyStateProps.Type

export const EmptyStateMessage = /* @__PURE__ */ UiSchema.TaggedEnum({ ClickedAction: { id: Schema.String }, ClickedSuggestion: {} })
export const EmptyStateEvents = /* @__PURE__ */ UiSchema.TaggedEnum({ RequestedAction: { id: Schema.String }, RequestedSuggestion: { query: Schema.String } })

const definition = /* @__PURE__ */ Component.define({
	name: "EmptyState",
	props: EmptyStateProps,
	model: Schema.Null,
	message: EmptyStateMessage,
	events: EmptyStateEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const EmptyStateLogic = definition.logic({
	init: () => null,
	update: {
		ClickedAction: ($, { id }) => $.props.actions?.some((action) => action.id === id) ? $.emit(EmptyStateEvents.RequestedAction({ id })) : $.model,
		ClickedSuggestion: ($) => ($.props.suggestion === undefined ? $.model : $.emit(EmptyStateEvents.RequestedSuggestion({ query: $.props.suggestion }))),
	},
})
