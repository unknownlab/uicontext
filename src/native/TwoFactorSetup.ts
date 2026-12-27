import { Image } from "@effect/ui-native/kit/Image"
import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { TwoFactorSetupLogic, TwoFactorSetupMessage as Msg, groupKey } from "../blocks/saas/TwoFactorSetup.core.ts"
import { isPending, outcomeOf, refusal } from "../blocks/saas/auth.ts"
import { AuthFrame } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { OneTimeCode } from "./OneTimeCode.ts"
import { themeOf } from "./Theme.ts"

export { TwoFactorSetupProps, TwoFactorSetupEvents, TwoFactorSetupMessage, TwoFactorSetupModel } from "../blocks/saas/TwoFactorSetup.core.ts"

/** Put the screen's cancel or secure export action in `actions`. Never write recovery
 * codes to the clipboard, persistent storage or a device share sheet on the user's behalf. */
export const TwoFactorSetup = Native.component(TwoFactorSetupLogic).make({
	view: (h, model) => {
		const p = h.props
		const theme = themeOf(h)
		const codes = p.recoveryCodes ?? []
		const busy = isPending(p.outcome)
		const reason = refusal(p.outcome, codes.length ? "finish" : "verify")
		const error = reason !== null && InlineNotice(h, { tone: "danger", text: reason })
		const codeStyle = { ...theme.type.control, color: theme.color.fg, fontVariant: ["tabular-nums"] } as const
		if (outcomeOf(p.outcome, "finish")?._tag === "Accepted") return AuthFrame(h, p.brand, "Two-step verification is on", "Use your authenticator the next time you sign in.")
		if (codes.length) return AuthFrame(h, p.brand, "Save your recovery codes", "Keep them somewhere safe. Each code works once.",
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.md }).children(codes.map((code, i) => h.text.key(String(i)).style(codeStyle).children(code))),
			h.slots.actions, error,
			Checkbox(h, { label: "I’ve saved my recovery codes", testID: "two-factor-saved", checked: model.saved, disabled: busy, invalid: model.savedTried && !model.saved,
				description: model.savedTried && !model.saved ? "Save your recovery codes before continuing." : undefined, onToggle: (checked) => Msg.ToggledSaved({ checked }) }),
			Button(h, { label: "Finish", tone: "primary", busy, disabled: busy, onPress: Msg.ClickedFinish() }))
		return AuthFrame(h, p.brand, "Set up two-step verification", "Scan this code or enter the setup key in your authenticator app.",
			Image(h, { source: { uri: p.qrCode }, resizeMode: "contain" }).style({ width: 180, height: 180, alignSelf: "center" }).prop("accessibilityLabel", "Setup QR code"),
			h.text.style(codeStyle).children(groupKey(p.secret)), error,
			OneTimeCode(h, { label: "Verification code", testID: "setup-code", disabled: busy, value: Redacted.make(model.code),
				error: model.tried && model.code.length < 6 ? "Enter all six digits." : undefined,
				onChange: (code) => Msg.ChangedCode({ code: Redacted.value(code) }), onComplete: (code) => Msg.FilledCode({ code: Redacted.value(code) }) }),
			Button(h, { label: "Verify", tone: "primary", busy, disabled: busy, onPress: Msg.SubmittedCode() }), h.slots.actions)
	},
})
