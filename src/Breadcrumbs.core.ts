import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

export const BreadcrumbStep = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** an emoji */
	icon: Schema.optional(Schema.String),
	href: Schema.optional(Schema.String),
})
export type BreadcrumbStep = typeof BreadcrumbStep.Type

export const BreadcrumbsProps = /* @__PURE__ */ Schema.Struct({
	/** the steps from the top to the current page, which is last */
	trail: Schema.Array(BreadcrumbStep),
	/** the landmark's name: "Breadcrumb" */
	label: Schema.optional(Schema.String),
	/** the most steps shown before the middle folds into "…" (4) */
	max: Schema.optional(Schema.Number),
})
export type BreadcrumbsProps = typeof BreadcrumbsProps.Type

export const BreadcrumbsMessage = /* @__PURE__ */ UiSchema.TaggedEnum({ ClickedStep: { id: Schema.String }, Expanded: {}, Collapsed: {} })
export const BreadcrumbsEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** a step without a link, or a folded one, was chosen */
	RequestedOpen: { id: Schema.String },
})

/** The steps shown, with the folded middle as null: first, …, the last `max - 2`. */
export const foldTrail = <A>(trail: ReadonlyArray<A>, max: number): ReadonlyArray<A | null> => {
	const keep = Math.max(3, max)
	if (trail.length <= keep) return trail
	return [trail[0]!, null, ...trail.slice(trail.length - (keep - 2))]
}

const definition = /* @__PURE__ */ Component.define({
	name: "Breadcrumbs", props: BreadcrumbsProps, model: Schema.Struct({ expanded: Schema.Boolean }),
	message: BreadcrumbsMessage, events: BreadcrumbsEvents, reads: { locale: localeSource, theme: themeSource },
})

export const BreadcrumbsLogic = definition.logic({
	init: () => ({ expanded: false }),
	onPropsChange: (props, previous) => props.trail.at(-1)?.id !== previous.trail.at(-1)?.id || props.max !== previous.max ? BreadcrumbsMessage.Collapsed() : undefined,
	update: {
		Collapsed: ($) => $.evolve({ expanded: false }),
		Expanded: ($) => $.evolve({ expanded: true }),
		ClickedStep: ($, { id }) => $.props.trail.slice(0, -1).some((step) => step.id === id)
			? $.evolve({ expanded: false }).emit(BreadcrumbsEvents.RequestedOpen({ id })) : $.model,
	},
})
