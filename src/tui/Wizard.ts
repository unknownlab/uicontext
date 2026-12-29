import type { OpenTui } from "@effect/ui-opentui"
import { wizardNavigation, type WizardNavigation } from "../forms/StepNavigation.ts"
import { actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { stepItems } from "./Stepper.ts"
import { tone } from "./tone.ts"

export * from "../forms/Wizard.core.ts"

/** Reserve a navigation block beside the owner's editors, which keep drafts across steps. */
export const wizardItems = <M>(options: WizardNavigation<M>) => {
	const nav = wizardNavigation(options)
	const steps = nav && stepItems(nav.navigation)
	const links = steps?.items.filter((item) => !item.disabled).map((item, y) => ({ ...item, y, text: item.link.label })) ?? []
	const controls = nav?.buttons.map((button, i) => ({ id: button.id, x: 0, y: links.length + i, label: "", text: button.label,
		disabled: !!options.busy, onPress: button.message })) ?? []
	return { items: [...links, ...controls], active: steps?.current?.link, saved: options.saved, description: nav?.description }
}

export const FormWizard = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof wizardItems<M>>, visible: number, children: OpenTui.NoTextInput<M, R>) => {
	const { active, saved, description } = list
	if (!active) return null
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.accent }).children(`${active.position(h)}: ${active.label(h)}`),
		description !== undefined && h.text.style({ fg: tone.muted }).children(description), children,
		saved !== undefined && h.text.style({ fg: tone.muted }).children(saved),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.text(h)), visible, "next"),
	)
}
