import type * as Native from "@effect/ui-native/Native"
import { wizardNavigation, type WizardNavigation } from "../../forms/StepNavigation.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopStepper } from "./Stepper.ts"

export * from "../../forms/Wizard.core.ts"

/** Keep navigation outside the keyed field group so a step change only remounts its editors. */
export const DesktopFormWizard = <M, R = never>(h: Native.H<M>, options: WizardNavigation<M> & { readonly id: string; readonly children: Native.NoTextInput<M, R> }) => {
	const nav = wizardNavigation(options)
	if (!nav) return null
	const theme = themeOf(h)
	return h.view.prop("testID", options.id).style({ gap: theme.space.md }).children(
		DesktopStepper(h, { ...nav.navigation, label: nav.label(h) }),
		h.view.key(nav.step.id).style({ gap: theme.space.sm }).children(
			nav.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(nav.description), options.children),
		options.saved !== undefined && h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.muted }).children(options.saved),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm, justifyContent: "flex-end" }).children(
			nav.buttons.map((button) => DesktopButton(h, { label: button.label(h), disabled: options.busy, busy: button.id === "next" && options.busy,
				onPress: button.message, tone: button.id === "next" ? "primary" : "neutral" }).key(button.id))),
	)
}
