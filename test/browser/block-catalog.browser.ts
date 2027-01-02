import { expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { BlocksCatalog } from "../../www/src/BlockCatalog.ts"
import { find, mount, until } from "./harness.ts"

it("combines host, section and search without offering a runnable ZIP for individual screens", async () => {
	const { root, dispose } = mount(BlocksCatalog, {}, { width: 320, height: 780 })
	try {
		const search = await find<HTMLInputElement>(root, "input[type=search]")
		const section = await find<HTMLSelectElement>(root, "select")
		const cards = () => [...root.querySelectorAll("li")]
		const links = () => [...root.querySelectorAll<HTMLAnchorElement>("a[download]")].map((link) => link.pathname)
		const click = (name: string) => userEvent.click([...root.querySelectorAll("button")].find((button) => button.textContent === name)!)
		const all = cards().length
		expect(links()).toHaveLength(4)
		await click("GPUI Desktop")
		await until(() => cards().length === 8, "desktop apps and screens")
		await userEvent.selectOptions(section, "starters")
		await until(() => cards().length === 2, "desktop apps")
		await userEvent.fill(search, "database")
		await until(() => cards().length === 1, "database")
		expect(links()).toEqual(["/examples/tables-desktop.zip"])
		expect(root.querySelector("img")?.getAttribute("src")).toBe("/previews/tables-desktop.webp")
		expect(root.querySelector('a[href="/blocks/tables/preview"]')?.textContent).toContain("Web preview")
		expect(root.querySelector('a[aria-label="Docs & code for Database"]')?.getAttribute("href")).toBe("/blocks/tables")
		await click("OpenTUI")
		await until(() => links()[0] === "/examples/tables-tui.zip", "terminal source")
		await userEvent.selectOptions(section, "screens")
		await userEvent.fill(search, "")
		await until(() => cards().length === 6, "standalone screens")
		expect(links()).toEqual([])
		await userEvent.fill(search, "zzz")
		await until(() => root.textContent!.includes("No blocks match"), "empty state")
		await click("Reset")
		await until(() => cards().length === all, "reset filters")
		expect(section.value).toBe("all")
		expect(search.value).toBe("")
	} finally {
		await dispose()
	}
})
