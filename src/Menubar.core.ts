import { Schema } from "effect"
import type { MenuEntry } from "./Menu.core.ts"

export const MenubarState = /* @__PURE__ */ Schema.Struct({
	/** the menu that's open, by name, or null */
	open: Schema.NullOr(Schema.String),
	/** the submenu open inside it, or null */
	submenu: Schema.NullOr(Schema.String),
})
export type MenubarState = typeof MenubarState.Type
export const menubarClosed: MenubarState = { open: null, submenu: null }

export interface MenubarMenu {
	readonly name: string
	readonly entries: ReadonlyArray<MenuEntry>
	readonly disabled?: boolean | undefined
}

/** Arrow navigation wraps at the ends and never opens a disabled menu. */
export const nextMenu = (menus: ReadonlyArray<MenubarMenu>, current: string | null, by: number): MenubarState => {
	const choices = menus.filter((menu) => !menu.disabled)
	if (!choices.length) return menubarClosed
	const index = choices.findIndex((menu) => menu.name === current)
	const at = index < 0 ? (by < 0 ? choices.length - 1 : 0) : (index + (by < 0 ? -1 : 1) + choices.length) % choices.length
	return { open: choices[at]?.name ?? null, submenu: null }
}
