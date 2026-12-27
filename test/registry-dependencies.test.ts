import { describe, expect, it } from "vitest"
import { buildItems, installed, itemAddress, missingImports } from "../scripts/registry-items.ts"

// Installing one item brings everything its files and its docs examples import: its own files, the
// items it depends on, and the items an example names in `uses`.
const items = buildItems()
const byName = new Map(items.map((item) => [item.name, item]))

describe("registry dependencies", () => {
	it("leave nothing an item's code or examples import uninstalled", () => {
		expect(missingImports(items)).toEqual([])
	}, 60_000)

	it("install each file with one item, and share the rest through dependencies", () => {
		const dialog = byName.get("dialog")!
		expect(dialog.registryDependencies).toContain(itemAddress("button"))
		expect(dialog.files.map((file) => file.path)).not.toContain("src/Button.ts")
		expect(installed(items, "dialog").flatMap((item) => item.files.map((file) => file.path))).toContain("src/Button.ts")
	})

	it("name only real items, in the address the CLI installs", () => {
		const names = new Set(items.map((item) => item.name))
		for (const item of items) {
			for (const dependency of item.registryDependencies ?? []) {
				expect(dependency.startsWith(itemAddress(""))).toBe(true)
				expect(names.has(dependency.slice(itemAddress("").length))).toBe(true)
			}
		}
	})

	it("follow dependency cycles to the end", () => {
		for (const item of items) expect(installed(items, item.name)[0]).toBe(item)
	})

	it("install cores without any rendering host, even through a shared file's owner", () => {
		const hosts = /^(?:@stylexjs\/|@opentui\/|@effect\/ui-(?:native|opentui)@|react-native(?:@|$))/u
		const carrying = items.filter((item) => item.name.endsWith("-core")).flatMap((item) =>
			installed(items, item.name).flatMap((one) =>
				[...one.dependencies ?? [], ...one.devDependencies ?? []].filter((pkg) => hosts.test(pkg)).map((pkg) => `${item.name}: ${one.name} needs ${pkg}`),
			),
		)
		expect(carrying).toEqual([])
	})

	it("give native and terminal items no browser styles, even through what they depend on", () => {
		const web = (path: string) => /(^|\/)Sx\.ts$/u.test(path) || (path.endsWith(".stylex.ts") && !path.startsWith("src/native/"))
		const carrying = items
			.filter((item) => /-(native|desktop|tui)$/u.test(item.name))
			.flatMap((item) => installed(items, item.name).flatMap((one) => one.files.filter((file) => web(file.path)).map((file) => `${item.name}: ${file.path}`)))
		expect(carrying).toEqual([])
	})

	it("ships each database entry with its own renderer and the same base and writes", () => {
		for (const host of ["", "native", "desktop", "tui"]) {
			const name = host ? `tables-${host}` : "tables"
			const files = installed(items, name).flatMap((item) => item.files.map((file) => file.path))
			const entries = files.filter((path) => /^src\/templates\/tables\/(?:[^/]+\/)?main\.ts$/u.test(path))
			expect(entries).toEqual([`src/templates/tables/${host ? `${host}/` : ""}main.ts`])
			expect(files).toContain("src/templates/tables/services/Base.ts")
			expect(files).toContain("src/templates/tables/writes.ts")
			if (host !== "tui") expect(files.some((f) => f.startsWith("src/tui/"))).toBe(false)
			if (!host || host === "tui") expect(files.some((f) => f.startsWith("src/native/"))).toBe(false)
			expect(files.includes("src/templates/tables/keyboard/Workbench.ts")).toBe(host === "tui" || host === "desktop")
		}
	})

	it("installs the same command menu core on every host", () => {
		for (const suffix of ["", "-core", "-native", "-desktop", "-tui"]) {
			const files = installed(items, `command-menu${suffix}`).flatMap((item) => item.files)
			const targets = files.filter((file) => file.path === "src/CommandMenu.core.ts").map((file) => file.target)
			expect([...new Set(targets)]).toEqual(["~/src/ui/uicontext/components/CommandMenu.core.ts"])
		}
	})

	it("keep the whole kit in one install", () => {
		expect(byName.get("all")!.registryDependencies).toBeUndefined()
	})
})
