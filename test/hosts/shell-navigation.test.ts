import { Cause, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { expect, it } from "vitest"
import { bootstrapState } from "../../src/app/Bootstrap.core.ts"
import { resizeSteps } from "../../src/Resizable.core.ts"
import { locate, point, start } from "../../src/tui/Actions.ts"
import { shellLayout } from "../../src/tui/AppShell.ts"
import { navItems } from "../../src/tui/Nav.ts"
import { panelCells } from "../../src/tui/Resizable.ts"
import { splitItems } from "../../src/tui/SplitView.ts"

it("does not mount stale member content on failure and resolves the requested route after sign-in", () => {
	const session = AsyncResult.success({ member: { id: "ada" } })
	const options = { requested: "projects", home: "home", allowed: (member: { id: string }) => member.id === "ada", onRetry: "retry",
		signIn: (page: string) => `guest:${page}`, signedIn: (member: { id: string }, page: string) => `${member.id}:${page}` }
	expect(bootstrapState({ ...options, session: AsyncResult.initial() }).kind).toBe("loading")
	const guest = bootstrapState({ ...options, session: AsyncResult.success({ member: null }) })
	expect(guest.kind === "guest" && guest.render()).toBe("guest:projects")
	const member = bootstrapState({ ...options, session })
	expect(member.kind === "member" && member.render()).toBe("ada:projects")
	const failed = AsyncResult.failureWithPrevious(Cause.fail("offline"), { previous: Option.some(session) })
	expect(bootstrapState({ ...options, session: failed })).toEqual({ kind: "failed", busy: false, retry: "retry" })
	const other = bootstrapState({ ...options, session: AsyncResult.success({ member: { id: "lee" } }) })
	expect(other.kind === "member" && other.render()).toBe("lee:home")
})

it("preserves focused blocks through resize and exposes a back route in stacked detail", () => {
	const pane = { id: "list", title: "List", items: [{ id: "a", label: "A", x: 0, y: 0 }], x: 0, y: 0 }
	const focus = point(start("nav"), "nav", "a")
	for (const columns of [100, 26, 100]) {
		const layout = shellLayout({ columns, rows: 8, main: pane, navigation: { ...pane, id: "nav" } })
		expect(locate(layout.blocks, focus)?.focus).toEqual(focus)
		const split = splitItems({ columns, open: true, backLabel: "Back", onBack: "list" })
		expect(split.list + split.detail + (split.list ? 1 : 0)).toBe(columns)
		expect(split.back).toBe("list")
	}
})

it("reveals a match in a folded section without altering its saved state", () => {
	const props = { label: "Pages", sections: [{ id: "docs", title: "Documents", items: [{ id: "a", label: "Root" }, { id: "b", parent: "a", label: "Guide" }] }] }
	const options = { closed: ["docs"], opened: { expanded: [], shut: [] }, onFold: String, onRequest: () => "open" }
	expect(navItems(props, { ...options, query: "guide" }).items.map((item) => item.id)).toContain("link:b")
	expect(navItems(props, options).items.map((item) => item.id)).toEqual(["section:docs"])
})

it("preserves every terminal cell, clamps and restores a folded neighbour", () => {
	const panels = [{ id: "a", label: "A", defaultSize: 30, collapsible: true }, { id: "b", label: "B", defaultSize: 70 }]
	expect(panelCells(17, [33, 33, 34])).toEqual([6, 5, 6])
	expect(resizeSteps(panels, [10, 90], [10, 90])[0]?.decrease).toBeUndefined()
	expect(resizeSteps(panels, [0, 100], [35, 65])[0]?.folded).toEqual([35, 65])
})
