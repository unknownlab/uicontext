import * as Native from "@effect/ui-native/Native"
import { MenuLogic, MenuMessage as Msg } from "../../Menu.core.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { MenuPanel } from "./MenuPanel.ts"

/** An in-flow action menu. It shares the browser's toggle, radio and close-on-pick rules. */
export const DesktopActionMenu = Native.component(MenuLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const open = !props.disabled && model.open
		const icon = props.icon === "chevron" ? "⌄" : props.icon === "grip" ? "⠿" : props.icon === "sliders" ? "☷" : props.icon ?? "⋯"
		return h.view.style({ gap: theme.space.xs, alignItems: props.align === "end" ? "flex-end" : "flex-start" }).children(
			DesktopButton(h, { label: props.iconOnly ? icon : props.label, accessibilityLabel: props.label,
				size: props.size === "md" ? "md" : "sm", emphasis: props.split?.emphasis ?? props.emphasis, tone: props.split?.tone,
				disabled: props.disabled, onPress: open ? Msg.RequestedCloseMenu() : Msg.RequestedOpenMenu() }, { expanded: open }),
			open && h.view.style({ alignSelf: "stretch" }).children(MenuPanel(h, {
				props: { label: props.title ?? props.label, entries: props.entries, submenu: model.submenu, ...props.search },
				onEmit: {
					Pick: ({ value }) => Msg.PickedMenuItem({ value }), Change: ({ query }) => Msg.TypedMenuQuery({ query }),
					Submenu: ({ value }) => value !== null ? Msg.RequestedOpenSubmenu({ value }) : Msg.RequestedCloseSubmenu({ value: model.submenu ?? "" }),
					Close: () => Msg.RequestedCloseMenu(), Traverse: () => undefined,
				},
			})),
		)
	},
})
