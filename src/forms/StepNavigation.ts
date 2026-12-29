import { type Step, stepStatus } from "../Stepper.core.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { stepperLabels } from "../locale/en/stepper.ts"
import { wizardLabels } from "../locale/en/wizard.ts"
import { indexIn, type WizardState } from "./Wizard.core.ts"

const { t } = labels({ ...stepperLabels, ...wizardLabels })
export interface StepNavigation<M> {
	readonly steps: readonly Step[]
	readonly current: string
	readonly completed?: readonly string[] | undefined
	readonly errors?: readonly string[] | undefined
	readonly label?: string | undefined
	readonly onCurrentChange?: ((id: string) => M) | undefined
}

export const stepLinks = <M>(options: StepNavigation<M>) => {
	const statuses = stepStatus(options.steps, options.current, options.errors, options.completed)
	return options.steps.map((step, index) => {
		const status = statuses[index]
		const active = step.id === options.current
		const reachable = !active && (status === "complete" || status === "error")
		const mark = (active ? "› " : "") + (status === "error" ? "! " : status === "complete" ? "✓ " : "")
		return { step, active, status, index, request: reachable ? options.onCurrentChange?.(step.id) : undefined,
			label: (h: LabelOwner) => `${mark}${index + 1}. ${step.title}${step.optional ? t(h, "stepper.optional") : ""}`,
			position: (h: LabelOwner) => t(h, "stepper.stepNOfTotal", { n: index + 1, total: options.steps.length }) }
	})
}

export interface WizardNavigation<M> {
	readonly steps: readonly Step[]
	readonly at: WizardState
	readonly lead?: string | undefined
	readonly onStep: (id: string) => M
	readonly onSubmit: M
	readonly onBack: M
	readonly onSkip?: M | undefined
	readonly nextLabel?: string | undefined
	readonly busy?: boolean | undefined
	readonly saved?: string | undefined
	readonly errors?: readonly string[] | undefined
}

export const wizardNavigation = <M>(options: WizardNavigation<M>) => {
	const { steps, at, busy } = options
	const index = indexIn(steps, at.step)
	const step = steps[index]
	if (!step) return undefined
	const navigation: StepNavigation<M> = { steps, current: at.step, completed: at.done, errors: options.errors, onCurrentChange: busy ? undefined : options.onStep }
	const buttons = [
		...(index > 0 ? [{ id: "back", label: (h: LabelOwner) => t(h, "wizard.back"), message: options.onBack }] : []),
		...(step.optional && options.onSkip !== undefined && index < steps.length - 1 ? [{ id: "skip", label: (h: LabelOwner) => t(h, "wizard.skipForNow"), message: options.onSkip }] : []),
		{ id: "next", label: (h: LabelOwner) => options.nextLabel ?? t(h, "wizard.continue"), message: options.onSubmit },
	]
	return { step, navigation, buttons, description: options.lead ?? step.description, label: (h: LabelOwner) => t(h, "wizard.setupSteps") }
}
