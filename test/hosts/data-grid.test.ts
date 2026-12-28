import { expect, it } from "vitest"
import { gridLayout, rangeOf, selectRow } from "../../src/DataGrid.core.ts"
import type { Item, Property } from "../../src/domain/Record.ts"

const fields: ReadonlyArray<Property> = [{ key: "score", label: "Score", kind: "number" }, { key: "team", label: "Team", kind: "text" }]
const records: ReadonlyArray<Item> = [2, 1, 4, 3].map((score) => ({ id: `${score}`, title: `Row ${score}`, values: { score, team: score % 2 ? "a" : "b" } }))
const source = { fields, records, view: { sort: [{ key: "score", direction: "desc" as const }] } }

it("selects in display order, never extending from a removed anchor to the head of the new list", () => {
	const grid = gridLayout(source)
	const first = selectRow(grid, [], null, "3", false)
	expect(selectRow(grid, first.selected, first.anchor, "1", true).selected).toEqual(["3", "2", "1"])
	const changed = gridLayout({ ...source, records: records.filter((r) => r.id !== "3") })
	expect(selectRow(changed, [], first.anchor, "1", true)).toEqual({ selected: ["1"], anchor: "1" })
})

it("keeps collapsed groups out of a reversed cell range and projects saved widths and filters", () => {
	const grid = gridLayout({ ...source, view: { ...source.view, groupBy: "team", hidden: ["team"], widths: { score: 123 },
		filter: { match: "all", conditions: [{ key: "score", op: "gte", value: 2 }] } } }, ["a"])
	expect(grid.columns.map((c) => c.width)).toEqual([280, 123])
	expect(grid.byId.size).toBe(4)
	expect(grid.order).toHaveLength(3)
	const range = rangeOf({ focus: { item: "4", key: "title" }, range: { item: "2", key: "score" } }, grid)
	expect(range?.rows.map((r) => r.id)).toEqual(["4", "2"])
	expect(range?.keys).toEqual(["title", "score"])
	expect(rangeOf({ focus: { item: "3", key: "title" }, range: null }, grid)).toBeNull()
})

it("reuses the same 50,000-row index for cursor movement but invalidates it for a new search", () => {
	const large = { ...source, records: Array.from({ length: 50_000 }, (_, score) => ({ id: `${score}`, title: `Row ${score}`, values: { score } })) }
	const grid = gridLayout(large)
	expect(grid.row.get("0")).toBe(49_999)
	expect(gridLayout({ ...large })).toBe(grid)
	expect(gridLayout({ ...large, search: "ROW 49999" }).visible.map((r) => r.id)).toEqual(["49999"])
})
