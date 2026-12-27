import { Command, Component } from "effect/ui"
import { Effect, Schema } from "effect"
export { AuthProvider, clock, emailProblem, isEmail, isPending, outcomeOf, refusal, requiredProblem, WaitOneSecond } from "./auth.ts"
import { buildingIcon, globeIcon, keyIcon, passkeyIcon } from "./Icons.ts"

/** "$1,234.50", or "$12" when `whole` and the amount has no cents. Amounts are in major units. */
export const formatMoney = (amount: number, currency: string, options: { readonly whole?: boolean; readonly locale?: string } = {}) => {
	const cents = !(options.whole === true && Number.isInteger(amount))
	return new Intl.NumberFormat(options.locale, { style: "currency", currency, minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }).format(amount)
}

/** A FormField's `error`, only when there is one (the field takes no `undefined`). */
export const errorOf = (problem: string | undefined): { readonly error?: string } => (problem === undefined ? {} : { error: problem })

/** Each provider's icon, so a sign-in screen ships these four and not the whole set. */
export const providerIcons = { passkey: passkeyIcon, building: buildingIcon, key: keyIcon, globe: globeIcon } as const

/**
 * Moves focus to the element with this id: for a control drawn by a kit component (a Checkbox),
 * which takes no ref. Elsewhere prefer `HtmlCommand.focus` with a ref.
 */
export const FocusById = /* @__PURE__ */ Command.make("saas/FocusById", { args: { id: Schema.String } }, ({ id }) =>
	Effect.sync(() => {
		if (typeof document === "undefined") return
		const element = document.getElementById(id)
		// a group (radios) takes focus on its tab stop, not on its frame
		const target = element?.matches("button, input, select, textarea, [tabindex]") === true
			? element
			: element?.querySelector<HTMLElement>('[tabindex="0"], input:not([type=hidden]), button')
		target?.focus()
	}).pipe(Effect.as(Component.noop)),
)
