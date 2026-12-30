import { describe, expect, it } from "vitest"
import { activate, catalog, demos, filter } from "../showcase/shared/catalog.ts"
import { downloadsPage, type Release, targets } from "../www/src/downloads.ts"
import { pageAt, twinPath } from "../www/src/pages.ts"

describe("Showcase", () => {
	it("rejects duplicate, unknown and wrong-host entries and hides unavailable fixtures", () => {
		expect(new Set(demos.map(({ id }) => id)).size).toBe(demos.length)
		for (const ids of [["switch-native"], ["missing-tui"], ["button-tui", "button-tui"]]) expect(() => catalog("tui", ids)).toThrow()
		const items = catalog("desktop", ["switch-desktop"])
		expect(filter(items, "checkbox")).toEqual([])
		expect(filter(items, " DIGEST ")).toEqual([demos[0]])
		expect(activate(demos[0], 1)).toBe(0)
		expect(activate(demos[2], 1)).toBe(2)
	})

	it("serves a direct route and a Markdown twin without a release", () => {
		expect(pageAt("/downloads")).toMatchObject({ title: "Downloads", index: true })
		expect(twinPath("/downloads")).toBe("/downloads.md")
		expect(downloadsPage().sections).toHaveLength(targets.length)
		expect(JSON.stringify(downloadsPage())).not.toContain("https:")
	})

	it("links only a verified exact asset for the reviewed version and platform", () => {
		const asset = {
			url: "https://github.com/unknownlab/uicontext/releases/download/showcase-v1.2.3/uicontext-showcase-1.2.3-desktop-macos-arm64.dmg",
			sha256: "a".repeat(64), signing: "Ad hoc", requirements: "macOS 15", bytes: 42, verified: true,
		}
		const release: Release = { schema: 1, source: "b".repeat(40), version: "1.2.3", assets: { macos: asset } }
		expect(JSON.stringify(downloadsPage(release))).toContain(asset.url)
		for (const stale of [{ version: "1.2.4" }, { assets: { linux: asset } }, { assets: { macos: { ...asset, verified: false } } },
			{ assets: { macos: { ...asset, sha256: "" } } }, { assets: { macos: { ...asset, url: "https://example.org/" } } }]) {
			expect(JSON.stringify(downloadsPage({ ...release, ...stale }))).not.toContain("https:")
		}
	})
})
