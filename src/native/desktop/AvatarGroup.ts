import * as Native from "@effect/ui-native/Native"
import { AvatarGroupLogic, AvatarGroupMessage, groupFold, moreText } from "../../AvatarGroup.core.ts"
import { countLabel, labels } from "../../locale/labels.ts"
import { avatarLabels } from "../../locale/en/avatar.ts"
import { themeOf } from "../Theme.ts"
import { DesktopAvatar } from "./Avatar.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopDialog } from "./Dialog.ts"
import { DesktopPersonLabel } from "./PersonLabel.ts"

const { t } = labels(avatarLabels)
export const DesktopAvatarGroup = Native.component(AvatarGroupLogic).make({
	view: (h, { open }) => {
		const theme = themeOf(h)
		const { people, label, size, max } = h.props
		const { shown, folded, hidden } = groupFold(people, max)
		const counted = countLabel(h, people.length, "person")
		const more = moreText(hidden)
		return h.view.prop("role", "group").prop("accessibilityLabel", `${label}: ${counted}`)
			.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.xs }).children(
				shown.map((person) => DesktopAvatar(h, { ...person, key: person.id, size: size ?? "xs" })),
				folded && (h.props.static ? h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(more)
					: DesktopButton(h, { label: more, accessibilityLabel: t(h, "avatar.moretextShowAllFormatcount", { moreText: more, formatCount: counted }),
						onPress: AvatarGroupMessage.ToggledMore({ open: true }), emphasis: "soft" }, { expanded: open })),
				folded && !h.props.static && open && DesktopDialog(h, { open, title: label, description: counted,
					onOpenChange: (next) => AvatarGroupMessage.ToggledMore({ open: next }),
					children: h.scroll.style({ maxHeight: 320 }).children(people.map((person) => DesktopPersonLabel(h, { key: person.id, person }))) }),
			)
	},
})
