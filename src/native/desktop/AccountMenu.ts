import * as Native from "@effect/ui-native/Native"
import { AccountMenuLogic, AccountMenuMessage as Msg, entriesOf, SIGN_OUT } from "../../AccountMenu.core.ts"
import { accountMenuLabels } from "../../locale/en/accountMenu.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { MenuPanel } from "./MenuPanel.ts"

const { t } = labels(accountMenuLabels)
export const DesktopAccountMenu = Native.component(AccountMenuLogic).make({
	view: (h, model) => {
		const props = h.props
		const label = [props.person.name, props.meta ?? props.person.email, props.workspace?.name].filter(Boolean).join(" · ")
		const name = t(h, "accountMenu.valueAccountMenu", { value: label })
		const entries = entriesOf(h, props).map((entry) => {
			const item = props.items?.find((i) => i.id === entry.value)
			return { _tag: "Item" as const, value: entry.value, label: entry.checked ? `✓ ${entry.label}` : entry.label,
				glyph: item?.glyph, shortcut: item?.shortcut, description: item?.group, tone: entry.value === SIGN_OUT ? "danger" as const : undefined }
		})
		return h.view.style({ gap: themeOf(h).space.xs, flexDirection: props.side === "top" ? "column-reverse" : "column" }).children(
			DesktopButton(h, { label, accessibilityLabel: name, disabled: entries.length === 0,
				onPress: model.open ? Msg.RequestedCloseMenu() : Msg.RequestedOpenMenu() }, { expanded: model.open }),
			model.open && entries.length > 0 && MenuPanel(h, { props: { label: name, entries, submenu: null }, onEmit: {
				Pick: ({ value }) => Msg.PickedMenuEntry({ value }), Close: () => Msg.RequestedCloseMenu(),
				Traverse: () => undefined, Change: () => undefined, Submenu: () => undefined,
			} }),
		)
	},
})
