import * as Native from "@effect/ui-native/Native"
import { CopyActionsLogic, CopyActionsMessage, keysText } from "../../CopyActions.core.ts"
import { copyActionsLabels } from "../../locale/en/copyActions.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import { Icon } from "../Icon.ts"
import { DesktopButton } from "./Button.ts"

export { clipboardLayer } from "../../Clipboard.ts"
const { t } = labels(copyActionsLabels)
export const DesktopCopyActions = Native.component(CopyActionsLogic).make({
	view: (h, { copied, failed }) => {
		const theme = themeOf(h)
		return h.view.prop("role", "group").prop("accessibilityLabel", h.props.label).style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
			h.props.items.map((item) => {
				const done = item.id === copied
				const label = done ? `${item.label}: ${t(h, "copyActions.copied")}` : item.label
				return h.view.key(item.id).children(DesktopButton(h, { label, size: "sm", emphasis: h.props.emphasis ?? "ghost",
					accessibilityLabel: item.keys ? `${label} (${keysText(item.keys)})` : label,
					icon: Icon(h, done ? "check" : item.icon ?? "copy", { size: 16, color: done ? theme.color.success : theme.color.muted }),
					onPress: CopyActionsMessage.PressedCopy({ id: item.id }) }),
					failed === item.id && h.text.prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(`${item.label}: ${t(h, "copyActions.couldnTCopy")}`))
			}))
	},
})
