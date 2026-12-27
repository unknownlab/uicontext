import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { reveal } from "../../src/native/desktop/Reveal.ts"
import { Component, UiSchema } from "effect/ui"
import { Locator, Play, Story } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopNav } from "../../src/native/desktop/Nav.ts"
import { DesktopResizable } from "../../src/native/desktop/Resizable.ts"
import { DesktopSlider } from "../../src/native/desktop/Slider.ts"
import { DesktopTabStrip } from "../../src/native/desktop/TabStrip.ts"
import { DesktopTreeView } from "../../src/native/desktop/TreeView.ts"
import { DesktopNavigationMenu } from "../../src/native/desktop/NavigationMenu.ts"
import { DesktopScrollArea } from "../../src/native/desktop/ScrollArea.ts"
import { run } from "./native.ts"

const values = Schema.Array(Schema.Finite)
const Msg = UiSchema.TaggedEnum({ Resize: { sizes: values }, Commit: { sizes: values }, Range: { range: Schema.Tuple([Schema.Finite, Schema.Finite]) } })
const Screen = Native.component({ name: "Panels", props: Schema.Struct({}), message: Msg,
	model: Schema.Struct({ sizes: values, commits: Schema.Int, range: Schema.Tuple([Schema.Finite, Schema.Finite]) }),
}).make({
	init: () => ({ sizes: [35, 65], commits: 0, range: [3, 7] }),
	update: { Resize: ($, { sizes }) => $.evolve({ sizes }), Commit: ($) => $.evolve({ commits: (n) => n + 1 }), Range: ($, { range }) => $.evolve({ range }) },
	view: (h, model) => DesktopResizable(h, { length: 700, label: "Queue", sizes: model.sizes, onResize: (sizes) => Msg.Resize({ sizes }), onCommit: (sizes) => Msg.Commit({ sizes }),
		panels: [
			{ label: "List", id: "list", defaultSize: 35, min: 20, max: 50, collapsible: true, content: h.text.children("Draft") },
			{ label: "Detail", id: "detail", defaultSize: 65, content: DesktopSlider(h, { label: "Price", testID: "price", minStepsBetween: 3,
				value: model.range, largeStep: 10, onMove: (range) => Msg.Range({ range }) }) },
		] }),
})

it("clamps the boundary, folds and restores it without dropping the other editor", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Screen, {})
	const handle = Locator.testId("resize-0-keys")
	yield* p.fire(handle, "keyPress", { key: "End" })
	expect(p.root.model()?.sizes).toEqual([50, 50])
	yield* p.fire(handle, "submit", { value: "" })
	expect(p.root.model()?.sizes).toEqual([0, 100])
	yield* p.expect(Locator.text("Draft")).toExist()
	yield* p.fire(Locator.testId("price-value-0"), "keyPress", { key: "PageUp" })
	yield* p.fire(handle, "submit", { value: "" })
	expect(p.root.model()).toEqual({ sizes: [50, 50], commits: 3, range: [4, 7] })
})))

it("clamps a page at the end and follows the user's wheel offset", () => {
	const s = Story.start(DesktopScrollArea, { label: "Log" })
	s.send({ _tag: "Content", size: 400 }).send({ _tag: "Size", size: 130 }).send({ _tag: "Go", offset: 400 })
	expect(s.current.model.offset).toBe(270)
	s.resolve(reveal, Component.noop).send({ _tag: "Scroll", offset: 91 })
	expect(s.current.model.offset).toBe(91)
})

it("keeps folder focus separate from selection and skips disabled siblings", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopTreeView, { label: "Files", selected: "folder", expanded: ["folder"], nodes: [
		{ id: "folder", label: "Docs", parent: null }, { id: "locked", label: "Locked", parent: "folder", disabled: true }, { id: "file", label: "File", parent: "folder" },
	] })
	const keys = Locator.testId("tree-keys")
	yield* p.fire(keys, "keyPress", { key: "ArrowDown" })
	expect(p.root.model()?.focus).toBe("file")
	yield* p.fire(keys, "keyPress", { key: "ArrowLeft" })
	expect(p.root.model()?.focus).toBe("folder")
})))

it("guards pinned tabs, moves by id and allows the parent to reject closing", () => {
	const s = Story.start(DesktopTabStrip, { label: "Tabs", current: "a", tabs: [{ id: "a", label: "A", closable: false }, { id: "b", label: "B", dirty: true }] })
	s.send({ _tag: "Close", id: "a" })
	expect(s.current.emitted).toEqual([])
	s.send({ _tag: "Move", id: "b", index: 0 }).emitted({ _tag: "RequestedMove", id: "b", index: 0 })
	s.send({ _tag: "Close", id: "b" }).emitted({ _tag: "RequestedClose", id: "b" })
})

it("asks the owner to follow a link, and leaves section folding intact across search", () => {
	Story.start(DesktopNavigationMenu, { label: "Docs", items: [{ _tag: "Link", label: "Help", href: "/help" }] })
		.send({ _tag: "Go", href: "/help" }).emitted({ _tag: "RequestedNavigate", href: "/help" })
	const s = Story.start(DesktopNav, { label: "Nav", closed: ["team"], sections: [{ id: "team", title: "Team", items: [{ id: "eng", label: "Engineering", link: "issues" }] }] })
	s.send({ _tag: "Search", text: "eng" }).resolve(reveal, Component.noop).send({ _tag: "ActivatedItem", id: "eng" }).emitted({ _tag: "RequestedOpen", id: "eng", link: "issues" })
	expect(s.current.model.closed).toEqual(["team"])
})
