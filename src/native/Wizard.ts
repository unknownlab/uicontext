import type * as Native from "@effect/ui-native/Native"
import { indexIn, type WizardState } from "../forms/Wizard.core.ts"
import { labels } from "../locale/labels.ts"
import { stepperLabels } from "../locale/en/stepper.ts"
import { wizardLabels } from "../locale/en/wizard.ts"
import type { Step } from "../Stepper.core.ts"
import { Button } from "./Button.ts"
import { FormSection } from "./FormLayout.ts"
import { Stepper } from "./Stepper.ts"
import { themeOf } from "./Theme.ts"

export * from "../forms/Wizard.core.ts"
const { t } = labels({ ...wizardLabels, ...stepperLabels })
export interface FormWizardOptions<M, R = never> {
	readonly id: string
	readonly steps: ReadonlyArray<Step>
	readonly at: WizardState
	readonly lead?: string | undefined
	readonly children: Native.NoTextInput<M, R>
	readonly onStep: (id: string) => M
	readonly onSubmit: M
	readonly onBack: M
	readonly onSkip?: M | undefined
	readonly nextLabel?: string | undefined
	readonly busy?: boolean | undefined
	readonly saved?: string | undefined
	readonly errors?: ReadonlyArray<string> | undefined
}

/** Keep drafts on the owner, not the current step. Persistence, if any, belongs to the app. */
export const FormWizard = <M, R = never>(h: Native.H<M>, options: FormWizardOptions<M, R>) => {
	const theme = themeOf(h)
	const { steps, at, busy } = options
	const i = indexIn(steps, at.step)
	const step = steps[i]
	if (!step) return null
	return h.view.prop("testID", options.id).style({ gap: theme.space.lg }).children(
		Stepper(h, { steps, current: at.step, completed: at.done, label: t(h, "wizard.setupSteps"), errors: options.errors,
			markersOnly: true, onCurrentChange: busy ? undefined : options.onStep }),
		FormSection(h, { title: step.optional ? step.title + t(h, "stepper.optional") : step.title,
			description: options.lead ?? step.description, children: options.children }).key(step.id),
		options.saved !== undefined && h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.muted }).children(options.saved),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm, justifyContent: "flex-end" }).children(
			i > 0 && Button(h, { label: t(h, "wizard.back"), disabled: busy, onPress: options.onBack }),
			step.optional && options.onSkip !== undefined && i < steps.length - 1 && Button(h, { label: t(h, "wizard.skipForNow"), disabled: busy, onPress: options.onSkip }),
			Button(h, { label: options.nextLabel ?? t(h, "wizard.continue"), disabled: busy, busy, onPress: options.onSubmit, tone: "primary" })),
	)
}
