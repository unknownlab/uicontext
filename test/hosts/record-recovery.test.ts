import { expect, it } from "vitest"
import { refused } from "../../src/domain/Outcome.ts"
import { draftItems } from "../../src/tui/DraftList.ts"
import { trashItems } from "../../src/tui/TrashList.ts"
import { navigate, point, start } from "../../src/tui/Actions.ts"
import { initialLinks, linkStep, recordLinkItems, RecordLinksMessage as Link, type RecordLinksProps } from "../../src/tui/RecordLinks.ts"
import { initialFiles, recordFileItems, recordFileStep, RecordFilesMessage as File, type RecordFilesProps } from "../../src/tui/RecordFiles.ts"

it("distinguishes untitled drafts and never activates a replacement after a live deletion", () => {
	const options = { label: "Drafts", drafts: ["a", "b"].map((id) => ({ id, heading: null, preview: id })), onDiscard: (id: string) => `discard:${id}`, onOpen: (id: string) => id }
	const drafts = draftItems({}, options)
	expect(drafts.items[0]?.label).toContain("Untitled")
	expect(drafts.items[1]?.activate()).toBe("discard:a")
	const saved = point(start("drafts"), "drafts", "discard:a")
	const layout = [{ id: "drafts", x: 0, y: 0, items: drafts.items }]
	expect(navigate(layout, saved, "down")).toMatchObject({ kind: "focus", focus: { last: { drafts: "discard:b" } } })
	expect(navigate([{ id: "drafts", x: 0, y: 0, items: drafts.items.slice(2) }], saved, "return")).toMatchObject({ kind: "focus" })
})

it("drops expired items before projecting actions, keeping archives and custom restore names", () => {
	const options = { label: "Trash", entries: [{ id: "old", at: "2026-03-01", heading: "Old" }, { id: "new", at: "2026-03-02", heading: "New" }], now: "2026-03-31", onRestore: (id: string) => id }
	const trash = trashItems({}, options)
	expect(trash.rows.map((row) => row.detail)).toEqual(["1 day left"])
	expect(trash.items.map((item) => item.id)).toEqual(["restore:new"])
	const all = trashItems({}, { ...options, keepDays: null, restoreLabel: "Reopen", onDelete: (id) => `delete:${id}` })
	expect(all.items.map((item) => item.activate())).toEqual(["new", "delete:new", "old", "delete:old"])
	expect(all.items[0]?.label).toBe("Reopen New")
	expect(all.rows[1]?.detail).toBe("")
})

it("offers the refused address and title for editing but honors a revoked permission", () => {
	const props: RecordLinksProps = { id: "issue", links: [], can: ["attach"] }
	const edited = { ...initialLinks(), adding: true, url: "code.example/PR", title: " Fix " }
	const result = linkStep(props, edited, Link.SubmittedLink())
	expect(result.event).toMatchObject({ _tag: "RequestedAttach", url: "https://code.example/PR", title: "Fix" })
	expect(linkStep(props, edited, Link.ChangedUrl({ url: "" })).model.title).toBe(" Fix ")
	expect(linkStep(props, result.model, Link.SubmittedLink()).event).toBeUndefined()
	const failed = { ...props, outcome: refused("issue:attach:1", "Offline") }
	const rows = recordLinkItems({}, failed, result.model, (msg) => msg)
	expect(rows.preview).toBe("Offline")
	const retry = rows.items[0]?.activate?.()
	expect(retry).toEqual(Link.ClickedEditAgain())
	expect(linkStep(failed, result.model, Link.ClickedEditAgain()).model).toMatchObject({ adding: true, url: "https://code.example/PR", title: "Fix" })
	expect(linkStep({ ...failed, can: [] }, result.model, Link.ClickedEditAgain()).model.adding).toBe(false)
})

it("rechecks the record and permissions on picker return, then rolls back a refused removal", () => {
	const file = { id: "a", name: "Notes", type: "text/plain", size: 12, uri: "file:///a" }
	const props: RecordFilesProps = { id: "ticket", can: ["add", "remove"], files: [file] }
	const picking = recordFileStep(props, initialFiles(), File.PressedPick({ from: "files" }))
	expect(picking.pick).toBeDefined()
	const picked = File.Picked({ record: "ticket", files: [{ ...file, id: "b" }] })
	expect(recordFileStep({ ...props, id: "other" }, picking.model, picked).event).toBeUndefined()
	expect(recordFileStep({ ...props, can: [] }, picking.model, picked).event).toBeUndefined()
	const remove = File.ClickedRemove({ file: file.id })
	expect(recordFileStep(props, picking.model, remove).event).toBeUndefined()
	const result = recordFileStep(props, initialFiles(), remove)
	const controls = { send: (msg: File) => msg._tag, open: (f: typeof file) => f.uri }
	expect(recordFileItems({}, props, result.model, controls).items.map((i) => i.id)).toEqual(["add"])
	const restored = recordFileItems({}, { ...props, outcome: refused("ticket:remove:1", "Offline") }, result.model, controls)
	expect(restored.problem?.message).toBe("Offline")
	expect(restored.items.find((i) => i.id === "open:a")?.activate?.()).toBe(file.uri)
})
