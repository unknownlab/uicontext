import * as Native from "@effect/ui-native/Native"
import { canSubmit, ComposerLogic, ComposerMessage as M, refusalIn } from "../../Composer.core.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"
import { themeOf } from "../Theme.ts"

/** A single-line, text-only reply. Rich formatting, files and suggestions use the full Composer. */
export const QuickReply = Native.component(ComposerLogic).make({
	view: (h, m) => {
		const props = h.props
		const issue = props.disabledReason ?? refusalIn(m)
		const submit = M.SubmittedDraft()
		const t = themeOf(h)
		return h.view.style({ gap: t.space.sm }).children(
			h.view.style({ flexDirection: "row", gap: t.space.md, alignItems: "center" }).children(
				DesktopField<M>(h, {
					id: "composer-field",
					label: props.label,
					value: m.draft,
					placeholder: props.placeholder ?? props.label,
					onChange: (text) => M.UpdatedDraft({ text }),
					onSubmit: submit,
				})
					.style({ flex: 1, minWidth: 0 })
					.prop("editable", props.disabledReason == null),
				DesktopButton<M>(h, {
					testID: "composer-submit",
					label: props.label,
					tone: "primary",
					disabled: !canSubmit(m, props),
					onPress: submit,
				}),
			),
			!!issue && h.text.style({ color: t.color.fg }).children(issue),
		)
	},
})
