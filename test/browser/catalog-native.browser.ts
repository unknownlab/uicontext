import { afterEach, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { multiHost, nativeOnly } from "../../scripts/hosts.ts"
import { Catalog } from "../../www/src/Catalog.ts"
import { find, mount, until } from "./harness.ts"

// The components index marks each piece that has an Effect UI Native view, and its Native filter
// keeps only those.

let dispose = async () => {}
afterEach(() => dispose())

const cards = (root: HTMLElement) => [...root.querySelectorAll<HTMLAnchorElement>("li a[href^='/docs/components/']")]
const marked = (card: HTMLElement) => [...card.querySelectorAll("span")].some((span) => span.textContent === "Web + Native" || span.textContent === "Native")

it("filters the index to the pieces with a native view", async () => {
	const mounted = mount(Catalog, {}, { width: 1000, height: 800 })
	dispose = mounted.dispose
	const button = await find<HTMLButtonElement>(mounted.root, "button[aria-pressed]")
	const all = cards(mounted.root).length
	const native = cards(mounted.root).filter(marked).length
	expect(native).toBeGreaterThan(0)
	expect(native).toBeLessThan(all)
	await userEvent.click(button)
	await until(() => cards(mounted.root).length === native, "only the marked pieces")
	expect(cards(mounted.root).every(marked)).toBe(true)
	expect(button.getAttribute("aria-pressed")).toBe("true")
	for (const card of cards(mounted.root)) {
		const slug = card.pathname.split("/").at(-1) ?? ""
		expect(multiHost[slug]?.views.native !== undefined || nativeOnly[slug]?.page !== undefined).toBe(true)
	}
})

it("combines task search with real desktop and terminal packages", async () => {
	const mounted = mount(Catalog, {}, { width: 320, height: 720 })
	dispose = mounted.dispose
	const input = await find<HTMLInputElement>(mounted.root, "input[type=search]")
	const all = cards(mounted.root)
	for (const host of ["desktop", "tui"] as const) {
		const button = await find<HTMLButtonElement>(mounted.root, `button[title*='${host === "desktop" ? "GPUI" : "OpenTUI"}']`)
		await userEvent.click(button)
		const expected = all.filter((card) => multiHost[card.pathname.split("/").at(-1) ?? ""]?.views[host])
		await until(() => cards(mounted.root).length === expected.length, host)
		expect(cards(mounted.root).map((card) => card.pathname)).toEqual(expected.map((card) => card.pathname))
	}
	await userEvent.fill(input, "retry draft")
	await until(() => cards(mounted.root).length === 5, "work record views")
	await userEvent.fill(input, "zzz")
	await until(() => !cards(mounted.root).length, "empty state")
	expect(mounted.root.textContent).toContain("No components for OpenTUI")
})
