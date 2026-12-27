import * as Native from "@effect/ui-native/Native"
import { BreadcrumbsLogic, BreadcrumbsMessage as Msg, foldTrail } from "../Breadcrumbs.core.ts"
import { breadcrumbsLabels } from "../locale/en/breadcrumbs.ts"
import { labels } from "../locale/labels.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export { BreadcrumbStep, BreadcrumbsEvents, BreadcrumbsProps } from "../Breadcrumbs.core.ts"
const { t } = labels(breadcrumbsLabels)

/** An ancestor opens through the parent, including one that would be a link on the web. */
export const breadcrumbView = (pointerButton?: typeof Button) => Native.component(BreadcrumbsLogic).make({
	view: (h, model) => {
		const theme = themeOf(h)
		const { props } = h
		const button = pointerButton ?? Button
		const shown = model.expanded ? props.trail : foldTrail(props.trail, props.max ?? (pointerButton ? 5 : 3))
		return h.view.prop("role", "group").prop("accessibilityLabel", props.label ?? t(h, "breadcrumbs.breadcrumb"))
			.style({ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space.xxs }).children(
				shown.map((step, index) => {
					const title = step?.icon ? `${step.icon} ${step.label}` : step?.label ?? "…"
					return h.view.key(step === null ? "fold" : `step:${step.id}`).style({ flexDirection: "row", alignItems: "center", maxWidth: "100%" }).children(
						index > 0 && h.text.prop("importantForAccessibility", "no").style({ color: theme.color.muted }).children("/"),
						index === shown.length - 1 ? h.text.style({ ...theme.type.control, color: theme.color.fg, flexShrink: 1, paddingHorizontal: theme.space.sm }).children(title)
							: button(h, { label: title, size: "sm", emphasis: "ghost",
								accessibilityLabel: step?.label ?? t(h, "breadcrumbs.lengthMore", { length: props.trail.length - shown.length + 1 }),
								onPress: step === null ? Msg.Expanded() : Msg.ClickedStep({ id: step.id }),
							}).style({ flexShrink: 1 }),
					)
				}),
			)
	},
})

export const Breadcrumbs = breadcrumbView()
