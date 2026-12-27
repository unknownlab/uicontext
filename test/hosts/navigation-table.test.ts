import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, Scene } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import type { Table as WebTable } from "../../src/Table.ts"
import type { PaginationOptions as WebPagination } from "../../src/Pagination.ts"
import { pageRange, rangeText, type PaginationOptions } from "../../src/Pagination.core.ts"
import { Breadcrumbs, BreadcrumbsEvents } from "../../src/native/Breadcrumbs.ts"
import { Pagination } from "../../src/native/Pagination.ts"
import { Table, type Column, type TableOptions } from "../../src/native/Table.ts"
import { DesktopBreadcrumbs } from "../../src/native/desktop/Breadcrumbs.ts"
import { DesktopPagination } from "../../src/native/desktop/Pagination.ts"
import { DesktopTable } from "../../src/native/desktop/Table.ts"
import { pageActions } from "../../src/tui/Pagination.ts"
import { type Accepts, parity, role, run } from "./native.ts"

// Columns draw host-specific content. Links and StyleX styles belong to the browser.
type BrowserTable = Parameters<typeof WebTable<never, string>>[1]
parity<Accepts<Omit<TableOptions<never, string>, "columns">, Omit<BrowserTable, "columns">>>(true)
parity<Accepts<Omit<Column<string, never>, "cell">, Omit<BrowserTable["columns"][number], "cell" | "style">>>(true)
parity<Accepts<PaginationOptions<never>, Omit<WebPagination<never>, "style" | "href">>>(true)

const press = { x: 0, y: 0 }
const button = (name: string) => role("button", { name })
const trail = ["Home", "Team", "Projects", "Library", "Drafts", "Notes"].map((label) => ({ id: label, label }))
const Msg = UiSchema.TaggedEnum({ Page: { page: Schema.Int }, Size: { size: Schema.Int, page: Schema.Int }, Sort: { descending: Schema.Boolean } })
const Items = Native.component({
	name: "PageTest", props: Schema.Struct({ desktop: Schema.Boolean, total: Schema.NullOr(Schema.Int) }), message: Msg,
	model: Schema.Struct({ page: Schema.Int, size: Schema.Int, descending: Schema.Boolean }),
}).make({
	init: () => ({ page: 4, size: 10, descending: false }),
	update: {
		Page: ($, { page }) => $.evolve({ page }), Size: ($, { size, page }) => $.evolve({ size, page }), Sort: ($, { descending }) => $.evolve({ descending }),
	},
	view: (h, model) => {
		const props = h.props
		const pagination = props.desktop ? DesktopPagination : Pagination
		const table: TableOptions<typeof Msg.Type, number> = {
			rows: Array.from({ length: props.total ?? 0 }, (_, i) => i + 1), rowKey: String, caption: "Queue", empty: "Nothing queued", narrow: !props.desktop,
			columns: [{ key: "job", heading: "Job", cell: (n) => `Job ${n}`, rowHeader: true },
				{ key: "size", heading: "Bytes", cell: (n) => n * 100, numeric: true, optional: true }],
		}
		return h.view.children(
			pagination(h, { page: model.page, pageSize: model.size, pageSizes: [10, 25], total: props.total, onPage: (page) => Msg.Page({ page }),
				onPageSize: (size, page) => Msg.Size({ size, page }) }),
			props.desktop ? DesktopTable(h, { ...table, sortable: ["size"], sort: { key: "size", descending: model.descending }, onSort: (_, descending) => Msg.Sort({ descending }) }) : Table(h, table),
		)
	},
})

describe("pages, trails and tables", () => {
	it.each([true, false])("exposes folded ancestors without making the current page an action (desktop: %s)", (desktop) => {
		const s = Scene.start(desktop ? DesktopBreadcrumbs : Breadcrumbs, { trail, max: 4 })
		s.expect(button("Notes")).toBeAbsent()
		s.expect(button("Projects")).toBeAbsent()
		s.fire(button("3 more"), "press", press).expect(button("Projects")).toExist()
		s.fire(button("Projects"), "press", press).emitted(BreadcrumbsEvents.RequestedOpen({ id: "Projects" }))
		s.expect(button("Projects")).toBeAbsent()
	})

	it("keeps the first row in range on resize and asks the owner to sort the full collection", () => {
		const s = Scene.start(Items, { desktop: true, total: 102 })
		s.fire(button("Page 5"), "press", press)
		s.fire(button("25"), "press", press)
		s.expect(Locator.text("26–50 of 102")).toExist()
		expect(s.get(button("Page 2")).props?.accessibilityState).toMatchObject({ selected: true })
		s.fire(button("Bytes ↑"), "press", press).expect(button("Bytes ↓")).toExist()
		expect(s.all(role("rowheader"))).toHaveLength(102)
		expect(s.get(button("Next page")).props?.cursor).toBe("pointer")
	})

	it("keeps large collections windowed and the headings outside the scrolling rows", () => run(Effect.gen(function* () {
		const s = yield* Play.make(Items, { desktop: true, total: 5000 })
		yield* s.expect(Locator.text("Job 1")).toExist()
		expect(s.root.all(role("rowheader")).length).toBeLessThan(100)
		expect(s.root.all(role("columnheader"))).toHaveLength(2)
	})))

	it("leaves room for touch targets and hides optional columns in narrow panes", () => {
		const s = Scene.start(Items, { desktop: false, total: 23 })
		s.expect(Locator.text("Page 3 of 3")).toExist()
		expect(s.all(role("columnheader"))).toHaveLength(1)
		expect(s.get(button("Next page")).props?.accessibilityState).toMatchObject({ disabled: true })
		s.fire(button("Previous page"), "press", press)
		s.expect(Locator.text("Page 2 of 3")).toExist()
		s.props({ desktop: false, total: 0 }).expect(Locator.text("Nothing queued")).toExist()
		s.expect(button("Next page")).toBeAbsent()
	})

	it("does not invent a last page for a server that only supplies a next cursor", () => {
		const p = { page: 3, total: null, pageSize: 10, hasMore: true, onPage: (page: number) => page }
		expect(pageRange(p)).toMatchObject({ pages: null, hasNext: true })
		expect(rangeText(p)).toBe("21–30")
		const actions = pageActions(p)
		expect(actions.map((a) => a.id)).toEqual(["previous", "next"])
		expect(actions[1]?.activate?.()).toBe(4)
		expect(pageActions({ ...p, hasMore: false })[1]?.disabled).toBe(true)
	})
})
