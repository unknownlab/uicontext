import { Component, UiSchema } from "effect/ui"
import { themeSource } from "./theme/key.ts"
import { localeSource } from "./locale/key.ts"
import { Schema } from "effect"
export const FeedbackScale = /* @__PURE__ */ Schema.Literals(["recommend", "satisfied"])
export type FeedbackScale = typeof FeedbackScale.Type

export const FeedbackSurveyProps = /* @__PURE__ */ Schema.Struct({
	/** whether it shows; the app keeps it */
	open: Schema.Boolean,
	/** 0 to 10, “how likely to recommend”, or 1 to 5, “how satisfied”; `recommend` by default */
	scale: Schema.optional(FeedbackScale),
	/** the question; a plain one for the scale by default */
	question: Schema.optional(Schema.String),
	/** what it asks once there's a score; “What's the main reason for your score?” by default */
	followUp: Schema.optional(Schema.String),
	/** words under the lowest and the highest score */
	lowWord: Schema.optional(Schema.String),
	highWord: Schema.optional(Schema.String),
	/** the answer is on its way: Send waits */
	busy: Schema.optional(Schema.Boolean),
	/** the answer arrived: the thank-you shows */
	sent: Schema.optional(Schema.Boolean),
	/** in the page's flow instead of over its bottom corner */
	inline: Schema.optional(Schema.Boolean),
	/** starts the ids inside it, unique on the page; "feedback" by default */
	id: Schema.optional(Schema.String),
	locale: Schema.optional(Schema.String),
})
export type FeedbackSurveyProps = typeof FeedbackSurveyProps.Type

export const FeedbackSurveyEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** send the score and the comment, which may be empty; set `busy`, then `sent` */
	RequestedSubmit: { score: Schema.Number, comment: Schema.String },
	/** closed: set `open` false; `score` is what was picked, if anything, and wasn't sent */
	RequestedDismiss: { score: Schema.NullOr(Schema.Number) },
})

export const FeedbackSurveyMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PickedScore: { score: Schema.Number },
	TypedComment: { text: Schema.String },
	SubmittedAnswer: {},
	ClickedClose: {},
})

/** The scores a scale offers, lowest first. */
export const scoresOf = (scale: FeedbackScale): ReadonlyArray<number> =>
	scale === "recommend" ? Array.from({ length: 11 }, (_, i) => i) : [1, 2, 3, 4, 5]

/** Where a 0–10 score falls: 9 and 10 promote, 7 and 8 are passive, 0 to 6 detract. */
export const npsGroup = (score: number): "promoter" | "passive" | "detractor" => (score >= 9 ? "promoter" : score >= 7 ? "passive" : "detractor")

/** The Net Promoter Score of some 0–10 answers: promoters' share less detractors', −100 to 100; null with none. */
export const netPromoterScore = (scores: ReadonlyArray<number>): number | null => {
	if (scores.length === 0) return null
	const promoters = scores.filter((s) => npsGroup(s) === "promoter").length
	const detractors = scores.filter((s) => npsGroup(s) === "detractor").length
	return Math.round(((promoters - detractors) / scores.length) * 100)
}

const definition = /* @__PURE__ */ Component.define({
	name: "FeedbackSurvey",
	props: FeedbackSurveyProps,
	model: Schema.Struct({ score: Schema.NullOr(Schema.Number), comment: Schema.String }),
	message: FeedbackSurveyMessage,
	events: FeedbackSurveyEvents,
	reads: { locale: localeSource, theme: themeSource },
})
export const FeedbackSurveyLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ score: null, comment: "" }),
	update: {
		PickedScore: ($, { score }) => $.props.busy || $.props.sent || !scoresOf($.props.scale ?? "recommend").includes(score) ? $.model : $.evolve({ score }),
		TypedComment: ($, { text }) => $.props.busy || $.props.sent ? $.model : $.evolve({ comment: text }),
		SubmittedAnswer: ($) => {
			const score = $.model.score
			if (score === null || $.props.busy || $.props.sent || !scoresOf($.props.scale ?? "recommend").includes(score)) return $.model
			return $.emit(FeedbackSurveyEvents.RequestedSubmit({ score, comment: $.model.comment.trim() }))
		},
		ClickedClose: ($) => $.evolve({ score: null, comment: "" }).emit(FeedbackSurveyEvents.RequestedDismiss({ score: $.props.sent === true ? null : $.model.score })),
	},
})
