import { expect, it } from "vitest"
import { fitColumns, layoutOf, stepCard } from "../../src/DashboardGrid.core.ts"
import { chainTo, matches, reportsOf, shown } from "../../src/OrgChart.core.ts"
import { searchCommands, type SearchProps } from "../../src/Search.core.ts"
import { moveItem } from "../../src/SortableList.core.ts"
import { timelineRows } from "../../src/StatusTimeline.core.ts"
import { contentsRows } from "../../src/TableOfContents.core.ts"
import { sidebarItems } from "../../src/tui/SidebarCustomizer.ts"
import { sortableItems } from "../../src/tui/SortableList.ts"

it("does not offer stale results while typing a scope or loading another page", () => {
	const props: SearchProps = { query: "old", status: "ready", results: [{ id: "1", title: "Old" }],
		scopes: [{ token: "from:", label: "Sender", values: [{ label: "Ana", value: "a" }] }] }
	const list = (draft: string, p = props) => searchCommands({}, p, draft).commands.map((c) => c.value)
	expect(list("old")).toContain("result:1")
	expect(list("from:an")).toEqual(["value:a"])
	expect(list("old", { ...props, status: "loading" })).not.toContain("result:1")
	expect(list("", { ...props, query: "", recent: [" a", "a", " "] })).toEqual(["recent:a", "scope:from:"])
})

it("keeps hidden links editable and moves by saved position", () => {
	const sections = [{ id: "main", items: ["a", "b"].map((id) => ({ id, label: id, href: `/${id}` })) }]
	const { items } = sidebarItems({}, sections, { order: { main: ["b", "a"] }, show: { b: "never" } }, (next) => next)
	const item = (id: string) => items.find((i) => i.id === id)
	expect(item("up:b")?.disabled).toBe(true)
	expect(item("show:b")?.activate?.()).toMatchObject({ show: { b: "always" } })
	expect(item("up:a")?.activate?.()).toMatchObject({ order: { main: ["a", "b"] } })
})

it("moves one place without mutating owner state or enabling boundary moves", () => {
	const items = ["a", "b"].map((id) => ({ id, label: id }))
	const list = sortableItems({ items, label: "Order", onReorder: (from, to) => moveItem(items, from, to) })
	expect(list.items.map((item) => item.disabled)).toEqual([true, false, false, true])
	expect(list.items[1]?.activate()).toEqual([items[1], items[0]])
	expect(items[0]?.id).toBe("a")
})

it("keeps the active anchor and passes the target to the reader", () => {
	const rows = contentsRows({ current: "b", items: [{ id: "a", text: "A" }, { id: "b", text: "B", level: 4, href: "#b" }], onSelect: (id, href) => [id, href] })
	expect(rows[1]).toMatchObject({ active: true, depth: 2 })
	expect(rows[1]?.activate()).toEqual(["b", "#b"])
})

it("distinguishes failure from waiting without colour and formats in the requested zone", () => {
	const rows = timelineRows({}, { label: "Run", locale: "en-US", timeZone: "UTC", steps: [
		{ title: "Build", state: "failed", datetime: "2026-01-02T03:04:00Z" }, { title: "Ship", state: "upcoming" }] })
	expect(rows[0]?.caption).toContain("Failed")
	expect(rows[1]?.caption).toContain("Next")
	expect(rows[0]?.detail).toContain("3:04")
})

it("finds hidden reports and retains the manager chain", () => {
	const people = [{ id: "a", name: "Ana", title: "Lead", manager: null }, { id: "b", manager: "a", name: "Lee", title: "Designer" }]
	expect(matches(people, "design")).toEqual(["b"])
	expect(shown(reportsOf(people), new Set())).toHaveLength(1)
	expect(shown(reportsOf(people), new Set(chainTo(people, "b")))).toHaveLength(2)
})

it("reflows the edited grid without persisting the narrow projection", () => {
	const a = { id: "a" }
	const saved = layoutOf([a, { id: "b" }], ["a", "b"].map((id, column) => ({ id, row: 0, column, width: 1, height: 1 })), 2)
	const moved = stepCard(saved, a, [1, 0], false, 2)
	expect(fitColumns(moved, 1).map((card) => card.id)).toEqual(["b", "a"])
	expect(moved.find((card) => card.id === "a")?.column).toBe(1)
})
