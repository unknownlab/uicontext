import * as Native from "@effect/ui-native/Native"
import { FeedbackSurveyLogic, FeedbackSurveyMessage as Msg, scoresOf } from "../FeedbackSurvey.core.ts"
import { formatNumber } from "../domain/Format.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { feedbackSurveyLabels } from "../locale/en/feedbackSurvey.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { FeedbackScale, FeedbackSurveyProps, FeedbackSurveyEvents, scoresOf, npsGroup, netPromoterScore } from "../FeedbackSurvey.core.ts"
const { t } = labels(feedbackSurveyLabels)
export const surveyForm = (button: typeof Button) => Native.component(FeedbackSurveyLogic).make({
	view: (h, model) => {
		const props = h.props
		if (!props.open) return h.view.style({ display: "none" })
		const theme = themeOf(h)
		const locale = props.locale ?? localeRead(h)?.locale
		const scale = props.scale ?? "recommend"
		const scores = scoresOf(scale)
		const question = props.question ?? t(h, scale === "recommend" ? "feedbackSurvey.recommend" : "feedbackSurvey.satisfied")
		const low = props.lowWord ?? t(h, scale === "recommend" ? "feedbackSurvey.notLikely" : "feedbackSurvey.veryUnsatisfied")
		const high = props.highWord ?? t(h, scale === "recommend" ? "feedbackSurvey.veryLikely" : "feedbackSurvey.verySatisfied")
		return h.view.prop("testID", props.id).prop("role", "group").prop("accessibilityLabel", t(h, "feedbackSurvey.feedback"))
			.style({ gap: theme.space.sm, ...(props.inline ? {} : { padding: theme.space.md, backgroundColor: theme.color.panel, borderRadius: theme.corner.control }) }).children(
				props.sent ? h.text.prop("role", "status").style({ ...theme.type.control, color: theme.color.fg }).children(t(h, "feedbackSurvey.thanks")) : h.view.style({ gap: theme.space.sm }).children(
					h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(question),
					h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(scores.map((score, i) => {
						const label = formatNumber(score, locale)
						const word = i === 0 ? low : i === scores.length - 1 ? high : undefined
						return button(h, { label, accessibilityLabel: word ? t(h, "feedbackSurvey.scoreWord", { score: label, word }) : label,
							emphasis: score === model.score ? "solid" : "outline", disabled: props.busy, size: "sm", onPress: Msg.PickedScore({ score }) },
						{ selected: score === model.score }).key(String(score))
					})),
					h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(`${low} – ${high}`),
					model.score !== null && scores.includes(model.score) && h.view.style({ gap: theme.space.sm }).children(
						TextField(h, { label: props.followUp ?? t(h, "feedbackSurvey.why"), value: model.comment, disabled: props.busy,
							multiline: true, onChange: (text) => Msg.TypedComment({ text }) }),
						button(h, { label: t(h, "feedbackSurvey.send"), busy: props.busy, busyLabel: t(h, "feedbackSurvey.sending"), onPress: Msg.SubmittedAnswer() }))),
				button(h, { label: t(h, "feedbackSurvey.close"), emphasis: "ghost", onPress: Msg.ClickedClose() }))
	},
})
export const FeedbackSurvey = surveyForm(Button)
