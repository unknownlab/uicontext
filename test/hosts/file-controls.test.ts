import { expect, it } from "vitest"
import { checkFileField } from "../../src/upload/FileField.core.ts"
import { checkDropzone } from "../../src/upload/Dropzone.core.ts"
import { browserItems } from "../../src/tui/FileBrowser.ts"
import { fileItems } from "../../src/tui/FileField.ts"
import { uploadItems } from "../../src/tui/UploadQueue.ts"

const file = { id: "a", name: "report.csv", type: "text/csv", size: 30, uri: "local:report" }
it("retains opaque handles, counts existing files only in multi mode and never clears on cancellation", () => {
	const field = { value: [file], accept: { maxFiles: 1 } }
	expect(checkFileField({}, field, [file]).accepted[0]).toBe(file)
	expect(checkFileField({}, { ...field, multiple: true }, [file]).refused[0]?.reason).toBe("count")
	expect(checkFileField({}, field, []).accepted).toEqual([])
	expect(field.value).toEqual([file])
	expect(checkDropzone({}, { label: "Import", disabledReason: "Locked" }, [file]).accepted).toEqual([])
	expect(checkDropzone({}, { label: "Import", accept: { types: ["image/*"] } }, [file]).refused[0]?.reason).toBe("type")
})
it("offers only applicable queue actions and shows the owner's refusal", () => {
	const failed = { ...file, outcome: { _tag: "Refused" as const, request: "a", reason: "Too large" } }
	const queue = uploadItems({}, { label: "Files", files: [failed] }, (msg) => msg._tag)
	expect(queue.items.map((row) => row.id)).toEqual(["retry:a", "remove:a"])
	expect(queue.items[0]?.label).toContain("Too large")
})
it("keeps form selections distinct from queued transfers, including a full multi-select and a paused upload", () => {
	const field = { value: [file], label: "Report", accept: { maxFiles: 1 }, onChoose: "choose", onRetry: (id: string) => id, onRemove: (id: string) => id }
	const single = fileItems({}, field)
	expect(single.items[0]?.disabled).toBe(false)
	expect(single.items[1]?.label).not.toContain("Waiting")
	const full = fileItems({}, { ...field, multiple: true, value: [{ ...file, paused: true, loaded: 15 }] })
	expect(full.items[0]?.disabled).toBe(true)
	expect(full.hint).toContain("1 file")
	expect(full.items[1]?.label).toMatch(/50%.*Paused/u)
	expect(full.items[1]?.activate?.()).toBe(file.id)
	expect(fileItems({}, { ...field, value: [], accept: { types: [".pdf"] } }).hint.toLowerCase()).toContain("pdf")
})

it("reports failed counts and completion and hides bulk actions together with a hidden queue summary", () => {
	const failed = { ...file, outcome: { _tag: "Refused" as const, request: "a", reason: "Retry later" } }
	const done = { ...file, id: "c", outcome: { _tag: "Accepted" as const, request: "c" } }
	const props = { label: "Files", files: [failed, { ...failed, id: "b" }, done] }
	const visible = uploadItems({}, props, (msg) => msg._tag)
	expect(visible.summary).toContain("2 failed")
	expect(visible.items.slice(0, 2).map((row) => row.id)).toEqual(["retryAll", "clear"])
	const hidden = uploadItems({}, { ...props, hideSummary: true }, (msg) => msg._tag)
	expect(hidden.summary).toBeNull()
	expect(hidden.items.map((row) => row.id)).toEqual(["retry:a", "remove:a", "retry:b", "remove:b", "remove:c"])
	expect(hidden.items.at(-1)?.label).toContain("Uploaded")
	expect(uploadItems({}, { label: "Files", files: [] }, (msg) => msg._tag).summary).toBeNull()
})

it("does not offer descendants as destinations and hides stale destructive actions", () => {
	const items = [{ id: "a", name: "A", kind: "folder" as const, parent: null }, { id: "b", name: "B", kind: "folder" as const, parent: "a" }]
	const ids = (selected: string[]) => browserItems({}, { label: "Files", items }, { sort: { by: "name", descending: false }, selected, renaming: null, draft: "" }, (msg) => msg._tag).items.map((i) => i.id)
	expect(ids(["a"])).not.toContain("to:b")
	expect(ids(["a"])).toContain("delete")
	expect(ids(["b"])).not.toContain("delete")
})
