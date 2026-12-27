import { Schema } from "effect"
import type { Step } from "../Stepper.core.ts"

export const WizardState = /* @__PURE__ */ Schema.Struct({
	step: Schema.String,
	/** steps finished, by Next or Skip; each one can be gone back to */
	done: Schema.Array(Schema.String),
	skipped: Schema.Array(Schema.String),
})
export type WizardState = typeof WizardState.Type

export const startWizard = (steps: ReadonlyArray<Step>): WizardState => ({ step: steps[0]?.id ?? "", done: [], skipped: [] })

export const indexIn = (steps: ReadonlyArray<Step>, id: string) => steps.findIndex((s) => s.id === id)

/** Finishes the current step and moves to the next. */
export const nextStep = (steps: ReadonlyArray<Step>, state: WizardState): WizardState => {
	const next = steps[indexIn(steps, state.step) + 1]
	return {
		step: next?.id ?? state.step,
		done: state.done.includes(state.step) ? state.done : [...state.done, state.step],
		skipped: state.skipped.filter((id) => id !== state.step),
	}
}

/** Skips an optional step: it counts as done, and the review says it was skipped. */
export const skipStep = (steps: ReadonlyArray<Step>, state: WizardState): WizardState => {
	const next = nextStep(steps, state)
	return { ...next, skipped: [...next.skipped, state.step] }
}

export const previousStep = (steps: ReadonlyArray<Step>, state: WizardState): WizardState => ({
	...state,
	step: steps[Math.max(0, indexIn(steps, state.step) - 1)]?.id ?? state.step,
})

/** Goes to a step already done, or the next one not done yet; never ahead of that. */
export const goToStep = (steps: ReadonlyArray<Step>, state: WizardState, id: string): WizardState => {
	const firstOpen = steps.findIndex((s) => !state.done.includes(s.id))
	const target = indexIn(steps, id)
	return target >= 0 && (state.done.includes(id) || target <= firstOpen) ? { ...state, step: id } : state
}

/** The id of a step's heading, which takes focus when the step changes. */
export const stepHeadingId = (wizard: string) => `${wizard}-step-title`
