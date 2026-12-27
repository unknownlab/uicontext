import type * as Native from "@effect/ui-native/Native"
import { eventOf, type MenuEvents } from "../../Menu.core.ts"
import { type MenubarMenu, menubarClosed, type MenubarState, nextMenu } from "../../Menubar.core.ts"
import { themeOf } from "../Theme.ts"
import { MenuPanel } from "./MenuPanel.ts"
import { DesktopButton } from "./Button.ts"

export { menubarClosed, MenubarState, type MenubarMenu } from "../../Menubar.core.ts"
export interface MenubarOptions<M> {
	readonly key?: string | undefined
	readonly label: string
	readonly menus: ReadonlyArray<MenubarMenu>
	readonly state: MenubarState
	readonly onStateChange: (state: MenubarState) => M
	/** The owner also decides whether the picked action should close the bar. */
	readonly onSelect: (event: typeof MenuEvents.Type, menu: string) => M | undefined
	readonly framed?: boolean | undefined
	readonly disabled?: boolean | undefined
}

/** An editor's own bar, independent of the window's application menu. */
export const DesktopMenubar = <M>(h: Native.H<M>, options: MenubarOptions<M>) => {
	const t = themeOf(h)
	const { state, onStateChange } = options
	const current = options.disabled ? undefined : options.menus.find((menu) => !menu.disabled && menu.name === state.open)
	const bar = h.view.style({ gap: t.space.xs }).children(
		h.view.prop("role", "menubar").prop("accessibilityLabel", options.label).style({ flexDirection: "row", flexWrap: "wrap", gap: t.space.xxs,
			...(options.framed ? { borderWidth: t.stroke.hairline, borderColor: t.color.line, borderRadius: t.corner.control, padding: t.space.xxs } : {}) }).children(
			options.menus.map((menu) => {
				const open = current === menu
				const show = onStateChange({ open: menu.name, submenu: null })
				const button = DesktopButton(h, { label: menu.name, disabled: options.disabled || menu.disabled, size: "sm", emphasis: open ? "soft" : "ghost",
					onPress: open ? onStateChange(menubarClosed) : show }, { expanded: open }).key(menu.name)
				return current && !open && !menu.disabled ? button.on("pointerEnter", show) : button
			}),
		),
		current && MenuPanel(h, { key: current.name, props: { entries: current.entries, label: current.name, submenu: state.submenu },
			onEmit: {
				Close: () => onStateChange(menubarClosed), Submenu: ({ value }) => onStateChange({ ...state, submenu: value }),
				Traverse: ({ by }) => onStateChange(nextMenu(options.menus, state.open, by)), Change: () => undefined,
				Pick: ({ value }) => {
					const event = eventOf(current.entries, value, undefined)
					return event && options.onSelect(event, current.name)
				},
			},
		}),
	)
	return options.key === undefined ? bar : bar.key(options.key)
}
