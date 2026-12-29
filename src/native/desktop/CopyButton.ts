import * as Native from "@effect/ui-native/Native"
import { CopyButtonLogic, CopyButtonMessage } from "../../CopyButton.core.ts"
import { copyButtonLabels } from "../../locale/en/copyButton.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import { Icon } from "../Icon.ts"
import { DesktopButton } from "./Button.ts"

/** Provide clipboardLayer with the desktop shell's write operation. Denial is not success. */
export { clipboardLayer } from "../../Clipboard.ts"
const { t } = labels(copyButtonLabels)
export const DesktopCopyButton = Native.component(CopyButtonLogic).make({
	view: (h, { feedback }) => {
		const theme = themeOf(h)
		const copied = feedback === "copied"
		const label = copied ? t(h, "copyButton.copied") : h.props.label
		// Keep the trailing icon under the pointer when the error below it needs more width.
		return h.view.style({ gap: theme.space.xs, alignItems: h.props.iconOnly ? "flex-end" : "flex-start" }).children(
			DesktopButton(h, { label, size: "sm", emphasis: h.props.emphasis ?? "outline", onPress: CopyButtonMessage.ClickedCopy(),
				accessibilityLabel: copied ? label : h.props.accessibleName ?? label, iconOnly: h.props.iconOnly,
				icon: Icon(h, copied ? "check" : "copy", { size: 16, color: copied ? theme.color.success : theme.color.muted }) }),
			feedback === "failed" && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(t(h, "copyButton.couldnTCopySelect")))
	},
})
