import type { PageKey } from "./PageKeys.core.ts"
import { acceptValues, snoozedDay, type TriageAction, triageActions, type TriageActionsModel, type TriageActionsProps } from "./TriageActions.core.ts"
import { triageActionsLabels } from "./locale/en/triageActions.ts"
import { type LabelOwner, labels, localeRead } from "./locale/labels.ts"

const { t } = labels(triageActionsLabels)
const keys = { accept: ["1", "!"], decline: ["2", "@"], duplicate: ["3", "#"], snooze: ["h"] } as const

/** Merge into the active page's key table. Never install a window subscription per record. */
export const triageBindings = <M>(props: TriageActionsProps, press: (action: TriageAction) => M): readonly PageKey<M>[] =>
	props.open != null || props.busy || props.shortcuts === false ? [] : triageActions(props).flatMap((action) =>
		keys[action].map((key) => ({ key, shift: action !== "snooze", message: press(action) })))

/** Retain the cancel path if the original disappears or eligibility changes mid-comparison. */
export const triagePanel = (h: LabelOwner, props: TriageActionsProps, model: TriageActionsModel) => {
	const { subject, open } = props
	const locale = props.locale ?? localeRead(h)?.locale
	const actionName = (action: TriageAction) => action === "snooze" && props.snoozedUntil != null
		? t(h, "triageActions.snoozedUntil", { when: snoozedDay(props.snoozedUntil, locale) }) : t(h, `triageActions.${action}`)
	const title = open == null ? t(h, "triageActions.label") : t(h, `triageActions.${open}Title`, { subject })
	const decision = open === "accept" || open === "decline" ? {
		note: t(h, `triageActions.${open}Note`), follow: t(h, "triageActions.subscribe"), subscribed: model.subscribe ?? props.subscribe ?? true,
		fields: open === "accept" ? props.fields : undefined, values: acceptValues(props, model), confirm: actionName(open),
	} : null
	const original = open === "duplicate" && !props.noDuplicate ? props.duplicateOf : null
	const comparison = original && {
		id: original.id, current: [subject, props.meta].filter(Boolean).join(" · "),
		original: [t(h, "triageActions.duplicateOf"), original.subject, original.meta].filter(Boolean).join(" · "),
		hint: t(h, "triageActions.duplicateHint"), confirm: actionName("duplicate"),
	}
	const snooze = open === "snooze" && props.now !== undefined ? { now: props.now, text: model.snoozeText, presets: props.presets, locale } : null
	return { title, decision, comparison, snooze, cancel: t(h, "triageActions.cancel"),
		another: open === "duplicate" && !props.noDuplicate ? t(h, "triageActions.pickAnother") : null,
		unsnooze: snooze && props.snoozedUntil != null ? t(h, "triageActions.unsnooze") : null,
		actions: open == null ? triageActions(props).map((action) => ({ action, label: actionName(action) })) : [] }
}
