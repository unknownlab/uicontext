import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { contextMenuClosed, ContextMenuState, type MenuEntry, MenuEvents } from "../../src/Menu.core.ts"
import { ReadingDirectionProvider } from "../../src/native/Direction.ts"
import { DesktopActionMenu } from "../../src/native/desktop/Menu.ts"
import { DesktopContextMenu } from "../../src/native/desktop/ContextMenu.ts"
import { DesktopMenubar, menubarClosed, MenubarState } from "../../src/native/desktop/Menubar.ts"
import { menuItems } from "../../src/tui/Menu.ts"
import { role, run } from "./native.ts"

const entries: MenuEntry[] = [
	{ _tag: "Label", label: "Page" }, { _tag: "Item", label: "Trash", value: "trash", disabled: true },
	{ _tag: "Submenu", value: "share", label: "Share", entries: [{ _tag: "Item", label: "Résumé", value: "resume", shortcut: "⌘R" }] },
	{ _tag: "Separator" }, { _tag: "Checkbox", value: "grid", label: "Grid", checked: false },
	{ _tag: "Radio", group: "size", value: "s", options: [{ label: "Small", value: "s" }, { label: "Large", value: "l" }] },
]
const Msg = UiSchema.TaggedEnum({
	Menu: { state: MenubarState }, Context: { state: ContextMenuState }, Pick: { action: MenuEvents, owner: Schema.NullOr(Schema.String) },
})
const Test = Native.component({ name: "MenuTest", message: Msg, props: Schema.Struct({}),
	model: Schema.Struct({ menu: MenubarState, context: ContextMenuState, picked: Schema.String }),
}).make({
	init: () => ({ menu: menubarClosed, context: contextMenuClosed, picked: "" }),
	update: {
		Menu: ($, { state }) => $.evolve({ menu: state }), Context: ($, { state }) => $.evolve({ context: state }),
		Pick: ($, { action, owner }) => $.evolve({ picked: `${owner}:${action.value}`, menu: menubarClosed, context: contextMenuClosed }),
	},
	view: (h, model) => h.view.children(
		DesktopMenubar(h, { label: "Editor", menus: [{ name: "File", entries }, { name: "Edit", entries, disabled: true }, { name: "View", entries }],
			state: model.menu, onStateChange: (state) => Msg.Menu({ state }), onSelect: (action, owner) => Msg.Pick({ action, owner }) }),
		DesktopContextMenu(h, { entries, state: model.context, title: "Note", onStateChange: (state) => Msg.Context({ state }),
			onSelect: (action, owner) => Msg.Pick({ action, owner }), view: (area) => area(h.view, "row").prop("testID", "area") }),
		DesktopActionMenu(h, { props: { entries, label: "Options", closeOnPick: true, search: { placeholder: "Find", empty: "Nothing" } },
			onEmit: { RequestedToggle: ({ checked }) => Msg.Pick({ owner: "toggle", action: MenuEvents.RequestedToggle({ checked, value: String(checked) }) }),
				RequestedPick: ({ value }) => Msg.Pick({ owner: "pick", action: MenuEvents.RequestedPick({ value }) }),
				RequestedPickRadio: ({ group, value }) => Msg.Pick({ owner: group, action: MenuEvents.RequestedPickRadio({ group, value }) }) } }),
	),
})
const press = { x: 0, y: 0 }
const field = Locator.testId("menu-search")

it("walks past disabled menus, enters and leaves a submenu, then closes the bar", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Test, {})
	const key = (key: string) => p.fire(field, "keyPress", { key })
	yield* p.fire(role("button", { name: "File" }), "press", press)
	yield* key("ArrowRight")
	expect(p.root.model()?.menu.open).toBe("View")
	yield* key("ArrowDown")
	yield* key("ArrowRight")
	yield* p.expect(Locator.text("⌘R")).toExist()
	yield* key("Escape")
	expect(p.root.model()?.menu).toEqual({ open: "View", submenu: null })
	yield* key("Escape")
	yield* p.expect(field).toBeAbsent()
})))

const RightToLeft = Native.component({ name: "RightToLeftMenu", props: Schema.Struct({}), message: Schema.Never, model: Schema.Struct({}) }).make({
	init: () => ({}), update: ($) => $.model,
	view: (h) => ReadingDirectionProvider(h, { props: { direction: "rtl" }, view: () => Test(h, { props: {} }) }),
})

it("uses Left to enter a submenu in right-to-left layouts", () => run(Effect.gen(function* () {
	const p = yield* Play.make(RightToLeft, {})
	yield* p.fire(role("button", { name: "File" }), "press", press)
	yield* p.fire(field, "keyPress", { key: "ArrowDown" })
	yield* p.fire(field, "keyPress", { key: "ArrowLeft" })
	yield* p.expect(Locator.text("⌘R")).toExist()
	yield* p.fire(field, "keyPress", { key: "ArrowRight" })
	yield* p.expect(Locator.text("⌘R")).toBeAbsent()
})))

it("keeps toggles open, honors closeOnPick and searches through submenu headings", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Test, {})
	const open = () => p.fire(role("button", { name: "Options" }), "press", press)
	yield* open()
	yield* p.fire(role("checkbox", { name: "Grid" }), "press", press)
	expect(p.root.model()?.picked).toBe("toggle:true")
	yield* p.fire(role("radio", { name: "Large" }), "press", press)
	expect(p.root.model()?.picked).toBe("size:l")
	yield* p.expect(field).toBeAbsent()
	yield* open()
	yield* p.fire(field, "input", { value: "share resume" })
	yield* p.fire(field, "keyPress", { key: "ArrowDown" })
	yield* p.fire(field, "submit", {})
	expect(p.root.model()?.picked).toBe("pick:resume")
	yield* p.expect(field).toBeAbsent()
})))

it("keeps a primary press for the row and forwards the secondary click's target", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Test, {})
	const area = Locator.testId("area")
	yield* p.fire(area, "pointerDown", { button: 0, ctrlKey: false })
	yield* p.expectIgnored()
	yield* p.expect(field).toBeAbsent()
	yield* p.fire(area, "pointerDown", { button: 2, ctrlKey: false })
	yield* p.fire(role("menuitem", { name: "Share" }), "press", press)
	yield* p.fire(role("menuitem", { name: "Résumé" }), "press", press)
	expect(p.root.model()?.picked).toBe("row:resume")
})))

it("projects terminal radio values and filters disabled submenus from search", () => {
	const items = (query: string) => menuItems({ entries: [...entries, { _tag: "Submenu", label: "Hidden", value: "hidden", disabled: true,
		entries: [{ _tag: "Item", value: "test", label: "Private" }] }], query, submenu: null, back: "Back", onSubmenu: String, onSelect: (e) => `${e._tag}:${e.value}` })
	expect(items("large")[0]?.onPress).toBe("RequestedPickRadio:l")
	expect(items("share resume")[0]?.onPress).toBe("RequestedPick:resume")
	expect(items("private")).toEqual([])
})
