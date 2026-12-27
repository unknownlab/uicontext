import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"

export const ChecklistStep = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	description: Schema.String,
	/** how long it takes: "2 min" */
	duration: Schema.optional(Schema.String),
	action: Schema.Struct({ label: Schema.String, href: Schema.optional(Schema.String) }),
	done: Schema.Boolean,
})
export type ChecklistStep = typeof ChecklistStep.Type

export const HelpLink = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	title: Schema.String,
	description: Schema.String,
	href: Schema.String,
	icon: Schema.Literals(["file", "compass", "chat", "folder"]),
})
export type HelpLink = typeof HelpLink.Type

export const WelcomeChecklistProps = /* @__PURE__ */ Schema.Struct({
	/** the person's first name */
	name: Schema.String,
	workspace: Schema.String,
	steps: Schema.Array(ChecklistStep),
	help: Schema.optional(Schema.Array(HelpLink)),
})
export type WelcomeChecklistProps = typeof WelcomeChecklistProps.Type

export const WelcomeChecklistMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ClickedStep: { id: Schema.String },
	ClickedAction: { id: Schema.String },
	ClickedTick: { id: Schema.String, done: Schema.Boolean },
	ClickedHide: {},
})

export const WelcomeChecklistEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** start a step: its action has no link, so the app opens it */
	RequestedStep: { id: Schema.String },
	/** mark a step done or not done by hand */
	RequestedDone: { id: Schema.String, done: Schema.Boolean },
	/** hide the checklist for good */
	RequestedHide: {},
})

/** The step open by default: the first not done. */
export const firstOpen = (steps: ReadonlyArray<ChecklistStep>) => steps.find((s) => !s.done)?.id ?? null

const definition = /* @__PURE__ */ Component.define({
	name: "WelcomeChecklist",
	props: WelcomeChecklistProps,
	/** the step the person opened; null follows the first not done */
	model: Schema.Struct({ open: Schema.NullOr(Schema.String) }),
	message: WelcomeChecklistMessage,
	events: WelcomeChecklistEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const WelcomeChecklistLogic = definition.logic({
	init: () => ({ open: null }),
	update: {
		ClickedStep: ($, { id }) => $.props.steps.some((step) => step.id === id) ? $.evolve({ open: id }) : $.model,
		ClickedAction: ($, { id }) => $.props.steps.some((step) => step.id === id) ? $.emit(WelcomeChecklistEvents.RequestedStep({ id })) : $.model,
		// A delayed press must not affect a step that has already gone away.
		ClickedTick: ($, { id, done }) => $.props.steps.some((step) => step.id === id && step.done !== done)
			? $.evolve({ open: done ? null : id }).emit(WelcomeChecklistEvents.RequestedDone({ id, done })) : $.model,
		ClickedHide: ($) => $.emit(WelcomeChecklistEvents.RequestedHide()),
	},
})
