import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { isPending, outcomeOf } from "../blocks/saas/auth.ts"
import { challengeProblem, TwoFactorChallengeLogic, TwoFactorChallengeMessage as Msg, type TwoFactorChallengeProps } from "../blocks/saas/TwoFactorChallenge.core.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { OneTimeCode } from "./OneTimeCode.ts"
import { TextField } from "./TextField.ts"

export { TwoFactorChallengeEvents, TwoFactorChallengeProps, TwoFactorChallengeMessage, TwoFactorChallengeModel } from "../blocks/saas/TwoFactorChallenge.core.ts"

export const ChallengeLinks = <M>(h: Native.H<M>, { links }: TwoFactorChallengeProps, onOpen: (href: string) => M) =>
	AuthNavigation(h, [
		{ label: "Lost your phone and your codes?", href: links.help },
		{ label: "Sign in as someone else", href: links.signIn },
	], onOpen)

export const TwoFactorChallenge = Native.component(TwoFactorChallengeLogic).make({
	view: (h, model) => {
		const outcome = outcomeOf(h.props.outcome, `verify:${model.attempt}`)
		const busy = isPending(outcome)
		const app = model.mode === "app"
		const error = challengeProblem(model, outcome)
		return AuthFrame(h, h.props.brand,
			app ? "Two-step verification" : "Use a recovery code",
			app ? "Enter the 6-digit code from your authenticator app." : "Enter one of the codes you saved when you turned on two-step verification. Each works once.",
			app ? OneTimeCode(h, {
				label: "6-digit code", testID: "two-factor-code", value: Redacted.make(model.code), readOnly: busy, error,
				onChange: (value) => Msg.ChangedCode({ code: Redacted.value(value) }),
				onComplete: (value) => Msg.FilledCode({ code: Redacted.value(value) }),
			}) : TextField(h, {
				key: "recovery", label: "Recovery code", testID: "two-factor-recovery", value: model.recovery, placeholder: "xxxx-xxxx",
				secure: true, autoCapitalize: "none", autoFocus: true, disabled: busy, error,
				onChange: (recovery) => Msg.UpdatedRecovery({ recovery }), onSubmit: Msg.SubmittedForm(),
			}),
			Checkbox(h, { label: "Don’t ask again on this device for 30 days", checked: model.trust, disabled: busy, onToggle: (checked) => Msg.ToggledTrust({ checked }) }),
			Button(h, { label: "Verify", tone: "primary", busy, busyLabel: "Checking…", onPress: Msg.SubmittedForm() }),
			Button(h, { label: app ? "Use a recovery code instead" : "Use your authenticator app instead", disabled: busy,
				emphasis: "ghost", onPress: app ? Msg.ClickedUseRecovery() : Msg.ClickedUseApp() }),
			h.slots.navigation,
		)
	},
})
