import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopConfirmDialog, DesktopTrigger } from "../../src/native/desktop/Dialog.ts"
import { DesktopPopover, popoverPlacement } from "../../src/native/desktop/Popover.ts"
import { DesktopTip } from "../../src/native/desktop/Tip.ts"
import { DesktopHoverCard } from "../../src/native/desktop/HoverCard.ts"
import { run } from "./native.ts"

const Msg = UiSchema.TaggedEnum({ Set: { state: Schema.String } })
const set = (state: string) => Msg.Set({ state })
const anchor = { x: 290, y: 380, width: 20, height: 20 }
const pane = { width: 320, height: 400 }
const Screen = Native.component({ name: "OverlayScreen", message: Msg, props: Schema.Struct({ disabled: Schema.Boolean }), model: Schema.String }).make({
	init: () => "",
	update: { Set: (_, { state }) => state },
	view: (h, state) => h.view.children(
		DesktopTrigger(h, { props: { label: "Delete", id: "delete", open: state === "ask" }, onEmit: { RequestedOpen: () => set("ask") } }),
		DesktopTrigger(h, { key: "info", props: { label: "Info", id: "info", open: state === "info" }, onEmit: { RequestedOpen: () => set("info") } }),
		DesktopTip(h, { label: "New", id: "new", text: "⌘N", onPress: set("new") }),
		DesktopHoverCard(h, { label: "Author", id: "author", target: "Ann", card: (name) => h.text.children(name), onPress: set("author") }),
		DesktopConfirmDialog(h, { title: "Delete?", open: state === "ask", description: "Permanently", confirmLabel: "Yes", confirmDisabled: h.props.disabled,
			onCancel: set("cancel"), onConfirm: set("deleted") }),
		DesktopPopover(h, { label: "Details", id: "details", anchor, pane, open: state === "info", onOpenChange: () => set("closed"), children: h.text.children("Owner") }),
	),
})
const id = Locator.testId
const press = { x: 0, y: 0 }

it.each([true, false])("starts on cancel and skips unavailable actions (disabled: %s)", (disabled) => run(Effect.gen(function* () {
	const p = yield* Play.make(Screen, { disabled })
	const actions = id("confirm-actions")
	yield* p.fire(id("delete"), "press", press)
	yield* p.fire(actions, "submit", { value: "" })
	expect(p.root.model()).toBe("cancel")
	yield* p.fire(id("delete-keys"), "submit", { value: "" })
	yield* p.fire(actions, "keyPress", { key: "Tab" })
	yield* p.fire(actions, "submit", { value: "" })
	expect(p.root.model()).toBe(disabled ? "cancel" : "deleted")
})))

it("flips and clamps a popover and dismisses by outside press or Escape", () => run(Effect.gen(function* () {
	expect(popoverPlacement(anchor, pane, 200, 4, "bottom", "left")).toMatchObject({ left: 120, bottom: 24, maxHeight: 376 })
	const p = yield* Play.make(Screen, { disabled: false })
	yield* p.fire(id("info"), "press", press)
	yield* p.fire(id("details-outside"), "press", press)
	yield* p.expect(Locator.text("Owner")).toBeAbsent()
	yield* p.fire(id("info"), "press", press)
	yield* p.fire(id("details-actions"), "keyPress", { key: "Escape" })
	expect(p.root.model()).toBe("closed")
})))

it.each(["author", "new"])("focus previews %s; Escape hides without following the link", (target) => run(Effect.gen(function* () {
	const p = yield* Play.make(Screen, { disabled: false })
	const keys = id(`${target}-keys`)
	yield* p.fire(keys, "focus", {})
	yield* p.expect(id(`${target}-preview`)).toExist()
	yield* p.fire(keys, "keyPress", { key: "Escape" })
	yield* p.expect(id(`${target}-preview`)).toBeAbsent()
	expect(p.root.model()).toBe("")
	yield* p.fire(keys, "submit", { value: "" })
	expect(p.root.model()).toBe(target)
})))
