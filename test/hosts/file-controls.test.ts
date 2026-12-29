import { expect, it } from "vitest"
import { checkFileField } from "../../src/upload/FileField.core.ts"
import { checkDropzone } from "../../src/upload/Dropzone.core.ts"
import { browserItems } from "../../src/tui/FileBrowser.ts"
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
it("does not offer descendants as destinations and hides stale destructive actions", () => {
	const items = [{ id: "a", name: "A", kind: "folder" as const, parent: null }, { id: "b", name: "B", kind: "folder" as const, parent: "a" }]
	const ids = (selected: string[]) => browserItems({}, { label: "Files", items }, { sort: { by: "name", descending: false }, selected, renaming: null, draft: "" }, (msg) => msg._tag).items.map((i) => i.id)
	expect(ids(["a"])).not.toContain("to:b")
	expect(ids(["a"])).toContain("delete")
	expect(ids(["b"])).not.toContain("delete")
})
