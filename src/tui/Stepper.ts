import type { OpenTui } from "@effect/ui-opentui"
import { stepLinks, type StepNavigation } from "../forms/StepNavigation.ts"
import { labels } from "../locale/labels.ts"
import { stepperLabels } from "../locale/en/stepper.ts"
import { actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(stepperLabels)
export const stepItems = <M>(options: StepNavigation<M>) => {
	const items = stepLinks(options).map((link) => ({ id: `step:${link.step.id}`, x: 0, y: link.index, label: link.step.title,
		disabled: link.request === undefined, onPress: link.request, link }))
	return { items, options, current: items.find((item) => item.link.active) }
}

export const Stepper = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof stepItems<M>>, visible: number) => {
	const active = list.current?.link
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.accent }).children(list.options.label ?? t(h, "stepper.progress"), active ? ` · ${active.position(h)}: ${active.step.title}` : ""),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.link.label(h)), visible, list.current?.id),
		active?.step.description !== undefined && h.text.style({ fg: tone.muted }).children(active.step.description),
	)
}
