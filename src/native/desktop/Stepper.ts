import type * as Native from "@effect/ui-native/Native"
import { stepLinks, type StepNavigation } from "../../forms/StepNavigation.ts"
import { labels } from "../../locale/labels.ts"
import { stepperLabels } from "../../locale/en/stepper.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

const { t } = labels(stepperLabels)
export const DesktopStepper = <M>(h: Native.H<M>, options: StepNavigation<M> & { readonly orientation?: "vertical" | "horizontal" }) => {
	const theme = themeOf(h)
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label ?? t(h, "stepper.progress"))
		.style({ flexDirection: options.orientation === "vertical" ? "column" : "row", flexWrap: "wrap", gap: theme.space.sm }).children(
			stepLinks(options).map(({ step, active, status, label, request, position }) => {
				const text = label(h)
				const name = `${position(h)}: ${text}${step.description ? ` · ${step.description}` : ""}`
				if (request !== undefined) return DesktopButton(h, { label: text, accessibilityLabel: name, onPress: request,
					tone: status === "error" ? "danger" : "accent", emphasis: "ghost" }).key(step.id)
				return h.text.key(step.id).prop("role", active ? "status" : undefined).prop("accessibilityLabel", name)
					.style({ ...theme.type.control, alignSelf: "center", flexShrink: 1, color: status === "error" ? theme.color.danger : active ? theme.color.fg : theme.color.muted }).children(text)
			}),
		)
}
