import { expect, it } from "vitest"
import { importStep, type ImportState } from "../../src/CsvImport.core.ts"
import { csvItems } from "../../src/tui/CsvImport.ts"

const props = { noun: "contact", fields: [{ key: "email", label: "Email", kind: "email" as const, required: true }], sample: { name: "contacts.csv", text: "Address\na@b.io\ninvalid" } }
const pick: ImportState = { stage: "pick" }
it("requires a mapping, previews validation and submits accepted records only once", () => {
	const map = importStep(props, pick, { type: "sample" }).state
	expect(importStep(props, map, { type: "submit" }).event).toBeUndefined()
	const options = csvItems({}, { ...props, state: map, choose: { type: "sample" }, send: (action) => action })
	const match = options.items[0]?.onPress
	if (!match) throw new Error("Missing mapping control")
	const ready = importStep(props, map, match).state
	const result = importStep(props, ready, { type: "submit" })
	expect(result.event).toMatchObject({ rows: [{ email: "a@b.io" }], skipped: 1 })
	expect(importStep(props, result.state, { type: "submit" }).event).toBeUndefined()
	expect(importStep(props, ready, { type: "reset" })).toEqual({ state: pick })
})
it("rejects oversize reads and header-only files before mapping", () => {
	for (const size of [5, 100]) expect(importStep({ ...props, maxSize: 10 }, pick, { type: "read", size, name: "data.csv", text: "Email" }).state).toMatchObject({ stage: "pick", error: expect.any(String) })
})
