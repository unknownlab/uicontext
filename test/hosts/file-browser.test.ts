import { Effect } from "effect"
import { Locator, Play, Story, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { destinations, FileBrowserLogic, FileBrowserMessage as Msg, type FileBrowserProps, moveIds, pathTo } from "../../src/FileBrowser.core.ts"
import { DesktopFileBrowser } from "../../src/native/desktop/FileBrowser.ts"
import { FileBrowser } from "../../src/native/FileBrowser.ts"
import { role, run } from "./native.ts"

const drive: FileBrowserProps = { label: "Documents", items: [
	{ id: "f", name: "Archive", parent: null, kind: "folder" },
	{ id: "inside", name: "Inside", parent: "f", kind: "folder" },
	{ id: "10", name: "Note 10", parent: null, kind: "file", size: 4000 },
	{ id: "2", name: "Note 2", parent: null, kind: "file", size: 600, modified: "2028-02-29" },
] }
const button = (name: string) => role("button", { name })
const press = { x: 0, y: 0 }
const item = (id: string) => Locator.testId(`files-item-${id}`)

it("opens by tap, selects without opening, and forgets a row removed by the owner", () => run(Effect.gen(function* () {
	const p = yield* Play.make(FileBrowser, drive)
	yield* p.expect(button("Note 2 600 B")).toExist()
	yield* p.expect(role("checkbox", { name: "Note 2" })).toExist()
	yield* p.fire(item("f"), "press", press)
	expect(p.root.emitted).toEqual([{ _tag: "RequestedChange", value: "f" }])
	yield* p.fire(item("2"), "longPress", press)
	yield* p.fire(item("10"), "press", press)
	expect(p.root.model()?.selected).toEqual(["2", "10"])
	p.root.setProps({ ...drive, items: drive.items.filter((r) => r.id !== "2") })
	yield* TestHost.settle
	yield* p.fire(button("Rename"), "press", press)
	yield* p.fire(Locator.testId("files-rename"), "input", { value: "  Notes  " })
	yield* p.fire(Locator.testId("files-rename"), "submit", { value: "  Notes  " })
	expect(p.root.emitted.at(-1)).toEqual({ _tag: "RequestedRename", id: "10", name: "Notes" })
})))

it("keeps keyboard selection in display order, separates editing keys and revokes an open rename", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopFileBrowser, drive)
	yield* p.expect(button("Note 2 2028-02-29 600 B")).toExist()
	const key = (key: string) => p.fire(Locator.testId("files-keys"), "keyPress", { key })
	yield* p.fire(item("f"), "press", press)
	yield* key("ArrowDown")
	expect(p.root.model()?.active).toBe("2")
	yield* key("F2")
	const editor = Locator.testId("files-rename")
	yield* p.fire(editor, "input", { value: "Discard me" })
	yield* p.fire(editor, "keyPress", { key: "Escape" })
	yield* key("F2")
	expect(p.root.model()?.draft).toBe("Note 2")
	p.root.setProps({ ...drive, readOnly: true })
	yield* TestHost.settle
	yield* p.expect(editor).toBeAbsent()
	yield* key("Delete")
	expect(p.root.emitted).toEqual([])
	yield* p.fire(Locator.testId("files-keys"), "submit", { value: "" })
	expect(p.root.emitted).toEqual([{ _tag: "RequestedOpen", id: "2" }])
})))

it("rejects recursive, stale, read-only and no-op moves from either a menu or a drop", () => {
	const story = Story.start(FileBrowserLogic, drive)
	story.send(Msg.ClickedItem({ id: "f", mod: false, shift: false }))
	story.send(Msg.PickedMoveTo({ to: "inside" })).send(Msg.Dropped({ to: "inside" }))
	expect(story.current.emitted).toEqual([])
	expect(destinations(drive, new Set(["f"]))).toEqual([])
	expect(moveIds(drive, ["2"], null)).toEqual([])
	expect(moveIds(drive, ["2"], "missing")).toEqual([])
	expect(moveIds({ ...drive, readOnly: true }, ["2"], "f")).toEqual([])
	story.send(Msg.ClickedItem({ id: "2", mod: false, shift: false })).send(Msg.ClickedItem({ id: "10", shift: true, mod: false }))
	story.send(Msg.PickedMoveTo({ to: "inside" }))
	expect(story.current.emitted).toEqual([{ _tag: "RequestedMove", ids: ["2", "10"], to: "inside" }])
})

it("walks deep paths without truncation and excludes malformed cyclic paths", () => {
	const items = Array.from({ length: 500 }, (_, i) => ({ id: String(i), parent: i ? String(i - 1) : null, name: String(i), kind: "folder" as const }))
	expect(pathTo(items, "499")).toHaveLength(500)
	expect(moveIds({ ...drive, items }, ["0"], "499")).toEqual([])
	expect(pathTo([...items, { id: "0", name: "0", parent: "499", kind: "folder" }], "499")).toEqual([])
})
