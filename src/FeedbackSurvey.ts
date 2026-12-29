import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button, ButtonLabel } from "./Button.ts"
import { Textarea } from "./FormControls.ts"
import { liveRegion, sx } from "./Sx.ts"
import { touchArea } from "./touch.stylex.ts"
import { formatNumber } from "./domain/Format.ts"
import { color, corner, density, elevation, font, motion, space, stroke, weight } from "./tokens.stylex.ts"
import { labels, localeOf } from "./Locale.ts"
import { feedbackSurveyLabels } from "./locale/en/feedbackSurvey.ts"

const { t } = labels(feedbackSurveyLabels)

// FeedbackSurvey: the one-question survey a product asks in the app: how likely you'd recommend it,
// 0 to 10, or how satisfied you are, 1 to 5. Picking a score opens a follow-up question under it;
// Send hands both to the app, and a thank-you takes their place. It sits in the bottom corner over
// the page, or `inline` in a page or a panel, and Close dismisses it at any step.
//
//   FeedbackSurvey(h, { props: { open: model.survey, scale: "recommend", followUp: "What should we fix first?" },
//     onEmit: { RequestedSubmit: ({ score, comment }) => Msg.AnsweredSurvey({ score, comment }), RequestedDismiss: () => Msg.ClosedSurvey() } })
//
// The app decides when to ask (after a week of use, not on the first visit) and how often.

import { FeedbackSurveyLogic, FeedbackSurveyMessage, scoresOf } from "./FeedbackSurvey.core.ts"
export { FeedbackScale, FeedbackSurveyProps, FeedbackSurveyEvents, scoresOf, npsGroup, netPromoterScore } from "./FeedbackSurvey.core.ts"

const rise = stylex.keyframes({ from: { opacity: 0, transform: `translateY(${motion.shift})` }, to: { opacity: 1, transform: "none" } })

const styles = stylex.create({
	root: {
		boxSizing: "border-box",
		containerType: "inline-size",
		position: "relative",
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr)",
		gap: space.md,
		padding: space.lg,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		color: color.fg,
		fontSize: font.sm,
	},
	fixed: {
		position: "fixed",
		zIndex: 40,
		insetBlockEnd: { default: space.lg, "@media (max-width: 639px)": space.sm },
		insetInlineEnd: { default: space.lg, "@media (max-width: 639px)": space.sm },
		insetInlineStart: { default: null, "@media (max-width: 639px)": space.sm },
		inlineSize: { default: "min(26rem, calc(100vw - 2 * 16px))", "@media (max-width: 639px)": "auto" },
		boxShadow: elevation.menu,
		animationName: rise,
		animationDuration: motion.enter,
		animationTimingFunction: motion.easeOut,
	},
	// a size container has no width of its own: give it one
	inline: { inlineSize: "min(100%, 32rem)" },
	close: {
		position: "absolute",
		insetBlockStart: space.sm,
		insetInlineEnd: space.sm,
		display: "grid",
		placeItems: "center",
		inlineSize: `calc(${density.control} - 4px)`,
		blockSize: `calc(${density.control} - 4px)`,
		padding: 0,
		borderWidth: 0,
		borderRadius: corner.control,
		backgroundColor: { default: "transparent", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		"::after": { content: touchArea.content, position: "absolute", insetInline: touchArea.reach, insetBlock: touchArea.reach },
	},
	fieldset: { display: "grid", gap: space.sm, minInlineSize: 0, margin: 0, padding: 0, borderWidth: 0 },
	legend: { boxSizing: "border-box", float: "inline-start", inlineSize: "100%", padding: 0, paddingInlineEnd: `calc(${density.control} - ${space.xs})`, marginBlockEnd: space.sm, fontSize: font.base, fontWeight: weight.semibold, overflowWrap: "anywhere" },
	// eleven in a row; two rows on a narrow card, so each stays a finger wide
	scores: { display: "grid", gap: space.xs },
	eleven: { gridTemplateColumns: { default: "repeat(11, minmax(0, 1fr))", "@container (max-width: 22rem)": "repeat(6, minmax(0, 1fr))" } },
	five: { gridTemplateColumns: "repeat(5, minmax(0, 1fr))" },
	score: {
		position: "relative",
		display: "grid",
		placeItems: "center",
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: { default: color.controlLine, ":has(:checked)": color.fg },
		borderRadius: corner.control,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover }, ":has(:checked)": color.fg },
		color: { default: color.fg, ":has(:checked)": color.panel },
		fontVariantNumeric: "tabular-nums",
		fontWeight: weight.medium,
		cursor: "pointer",
		outline: { default: "none", ":has(:focus-visible)": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: stroke.focusGap,
		transitionProperty: "transform, background-color",
		transitionDuration: motion.fast,
		transitionTimingFunction: motion.easeOut,
		transform: { default: null, ":active": `scale(${motion.press})` },
	},
	input: { position: "absolute", inset: 0, margin: 0, opacity: 0, cursor: "inherit" },
	question: { display: "block" },
	ends: { display: "flex", justifyContent: "space-between", gap: space.md, color: color.muted, fontSize: font.xs },
	form: { display: "grid", gap: space.sm },
	label: { fontWeight: weight.medium, overflowWrap: "anywhere" },
	actions: { display: "flex", justifyContent: "flex-end" },
	thanks: { margin: 0, paddingInlineEnd: `calc(${density.control} - ${space.xs})`, fontSize: font.base, fontWeight: weight.semibold },
})

const cross = <M>(h: Html.H<M>) =>
	h.svg.attrs({ viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", "aria-hidden": "true" }).children(
		h.path.attrs({ d: "M4.5 4.5l7 7M11.5 4.5l-7 7", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round" }),
	)

/** A one-question survey: a 0–10 or 1–5 score, a follow-up question, and thanks. */
export const FeedbackSurvey = /* @__PURE__ */ Html.component(FeedbackSurveyLogic).make({
	view: (h, model) => {
		const props = h.props
		if (!props.open) return h.div.attrs({ hidden: "" })
		const base = props.id ?? "feedback"
		const locale = localeOf(h, props.locale)
		const scale = props.scale ?? "recommend"
		const scores = scoresOf(scale)
		const low = props.lowWord ?? (scale === "recommend" ? t(h, "feedbackSurvey.notLikely") : t(h, "feedbackSurvey.veryUnsatisfied"))
		const high = props.highWord ?? (scale === "recommend" ? t(h, "feedbackSurvey.veryLikely") : t(h, "feedbackSurvey.verySatisfied"))
		const question = props.question ?? (scale === "recommend" ? t(h, "feedbackSurvey.recommend") : t(h, "feedbackSurvey.satisfied"))
		const inline = props.inline === true
		return h.section
			.attrs({ "aria-label": t(h, "feedbackSurvey.feedback"), ...sx(styles.root, inline ? styles.inline : styles.fixed) })
			.on("keydown", ({ key }) => (key === "Escape" && !inline ? FeedbackSurveyMessage.ClickedClose() : undefined))
			.children(
				h.button.attrs({ type: "button", "aria-label": t(h, "feedbackSurvey.close"), ...sx(styles.close) }).on("click", FeedbackSurveyMessage.ClickedClose()).children(cross(h)),
				// the thanks replaces the questions in the same live region, so it's read when it comes
				h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.thanks) }).children(props.sent === true ? t(h, "feedbackSurvey.thanks") : null),
				props.sent === true
					? null
					: h.form
						.attrs({ novalidate: "", ...sx(styles.form) })
						.on("submit", FeedbackSurveyMessage.SubmittedAnswer(), { preventDefault: true })
						.children(
							h.fieldset.attrs(sx(styles.fieldset)).children(
								// the padding keeps clear of Close, so it's on the legend; the text runs its own way inside
								h.legend.attrs(sx(styles.legend)).children(h.span.attrs({ dir: "auto", ...sx(styles.question) }).children(question)),
								h.div.attrs(sx(styles.scores, scale === "recommend" ? styles.eleven : styles.five)).children(
									scores.map((score, i) =>
										h.label.key(String(score)).attrs(sx(styles.score)).children(
											h.input
												.attrs({
													type: "radio",
													name: `${base}-score`,
													value: String(score),
													// the end scores say what they mean
													"aria-label": i === 0 ? t(h, "feedbackSurvey.scoreWord", { score: formatNumber(score, locale), word: low })
														: i === scores.length - 1 ? t(h, "feedbackSurvey.scoreWord", { score: formatNumber(score, locale), word: high })
														: undefined,
													...sx(styles.input),
												})
												.checked(model.score === score)
												.on("change", FeedbackSurveyMessage.PickedScore({ score })),
											h.span.attrs({ "aria-hidden": i === 0 || i === scores.length - 1 ? "true" : undefined }).children(formatNumber(score, locale)),
										)),
								),
								h.div.attrs({ "aria-hidden": "true", ...sx(styles.ends) }).children(h.span.children(low), h.span.children(high)),
							),
							model.score === null
								? null
								: h.div.key("follow-up").attrs(sx(styles.form)).children(
									h.label.attrs({ for: `${base}-comment`, dir: "auto", ...sx(styles.label) }).children(props.followUp ?? t(h, "feedbackSurvey.why")),
									Textarea(h)
										.attrs({ id: `${base}-comment`, rows: "3", dir: "auto" })
										.value(model.comment)
										.on("input", ({ value }) => FeedbackSurveyMessage.TypedComment({ text: value })),
									h.div.attrs(sx(styles.actions)).children(
										Button(h, { tone: "primary", type: "submit" })
											.attrs({ "aria-disabled": props.busy === true ? "true" : undefined })
											.children(ButtonLabel(h, props.busy === true, t(h, "feedbackSurvey.send"), t(h, "feedbackSurvey.sending"))),
									),
								),
						),
			)
	},
})
