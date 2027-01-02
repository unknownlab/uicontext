import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { catalog as library } from "../scripts/catalog.ts"
import { generate } from "../showcase/generate.ts"
import { dataGrid, grid } from "../showcase/shared/grid.ts"
import { plan, queue, review, reviewers, schedule } from "../showcase/shared/tasks.ts"
import { multiHost, nativeOnly } from "../scripts/hosts.ts"
import { activate, available, catalog, demos, filter, install, packages } from "../showcase/shared/catalog.ts"
import { attachment, changeWork, deleteWork, initialWork, listProps, newWork, openWork, saveWork, undoWork } from "../showcase/shared/work.ts"
import { components, hostsOf, itemGuides } from "../www/src/components.ts"
import { downloadsPage, type Release, targets, verifiedDownload } from "../www/src/downloads.ts"
import { pageAt, showcaseReleases, twinPath } from "../www/src/pages.ts"

describe("Showcase", () => {
	it("rejects duplicate, unknown and wrong-host entries and hides unavailable fixtures", () => {
		expect(readFileSync("showcase/shared/index.ts", "utf8")).toBe(generate())
		expect(new Set(demos.map(({ id }) => id)).size).toBe(demos.length)
		for (const ids of [["switch-native"], ["missing-tui"], ["button-tui", "button-tui"]]) expect(() => catalog("tui", ids)).toThrow()
		const items = catalog("desktop", ["switch-desktop"])
		expect(filter(items, "checkbox")).toEqual([])
		expect(filter(items, " DIGEST ")).toEqual([demos[0]])
		expect(activate(demos[0], 1)).toBe(0)
		expect(activate(demos[2], 1)).toBe(2)
	})

	it("matches library names, host views and the files delivered by each package", () => {
		const registry: { items: { name: string, files: { path: string }[] }[] } = JSON.parse(readFileSync("registry.json", "utf8"))
		const names = new Set(registry.items.map(({ name }) => name))
		for (const { slug } of components) {
			if (itemGuides[slug]) continue
			const expected = ["web", "native", "desktop", "tui"].filter((host) => names.has(host === "web" ? slug : `${slug}-${host}`))
			expect(hostsOf(slug), slug).toEqual(expected)
		}
		for (const host of ["native", "desktop", "tui"] as const) {
			const items = catalog(host)
			expect(items).toEqual(demos.filter((item) => available(item, host)))
			expect(items).toHaveLength({ native: 24, desktop: 21, tui: 19 }[host])
			expect(filter(items, "split view", "Navigation", host).map(({ id }) => id)).toEqual(["split-view"])
			expect(filter(items, "split view", "Templates", host).length).toBe(host === "desktop" ? 1 : 0)
			expect(filter(items, "Command Menu", "All", host).map((demo) => demo.id)).toContain(host === "tui" ? "inbox" : "command-menu")
			for (const demo of items) {
				expect(filter(items, demo.title)).toContain(demo)
				const entry = library[demo.category]?.[demo.id]
				if (demo.category !== "Templates" && demo.id !== "record-list") expect(entry?.[0]).toBe(demo.title)
				expect(demo.description.trim()).not.toBe("")
				expect(install(demo, host)).toBe(`npx shadcn@latest add ${packages(demo, host).map((name) => `https://uicontext.unknownlab.io/r/${name}.json`).join(" ")}`)
				for (const name of packages(demo, host)) {
					const id = name.slice(0, -host.length - 1)
					const paths = demo.category === "Templates" ? [`src/templates/${id}/${host}/App.ts`] : multiHost[id]?.views[host] ?? (host === "native" ? nativeOnly[id]?.views : undefined)
					expect(paths?.length).toBeGreaterThan(0)
					const matches = registry.items.filter((item) => item.name === name)
					expect(matches).toHaveLength(1)
					expect(matches[0]?.files.map((file) => file.path)).toEqual(expect.arrayContaining([...(paths ?? [])]))
				}
			}
			expect(filter(items, "property pickers").map(({ id }) => id)).toEqual(["record-list"])
		}
	})

	it("keeps invalid and refused drafts off the list, then reveals the saved row by ID", () => {
		const initial = { ...initialWork(), query: "keyboard" }
		const draft = openWork(initial, "B2")
		const invalid = saveWork(changeWork(draft, "title", " x "))
		expect(invalid.error).toContain("3 characters")
		expect(invalid.failed).toBe(false)
		const missing = saveWork(changeWork(changeWork(invalid, "title", "Check focus"), "status", null))
		expect(missing.error).toBe("Choose a status")
		const failed = saveWork(changeWork(missing, "status", "Done"))
		expect(failed.error).toBe("Local save failed")
		expect(failed.rows).toEqual(initial.rows)
		const saved = saveWork(failed)
		expect(saved).toMatchObject({ query: "", draft: null, selected: "B2", error: "" })
		expect(listProps(saved).records[1]?.title).toBe("Check focus · Done")
		expect(initialWork().rows).toEqual(initial.rows)
	})

	it("creates, previews, removes and restores a task without recycling IDs", () => {
		const draft = newWork(initialWork())
		const saved = saveWork(saveWork(changeWork(draft, "title", "Review tabs")))
		expect(saved.selected).toBe("N1")
		expect(saved.rows).toHaveLength(4)
		const file = attachment(saved.rows[3]!)
		expect(decodeURIComponent(file.props.files[0]!.uri.split(",")[1]!)).toBe(file.body)
		const removed = deleteWork(openWork(saved, "N1"))
		expect(removed.rows).toEqual(initialWork().rows)
		expect(undoWork(removed).rows).toEqual(saved.rows)
		expect(newWork(removed).draft?.id).toBe("N2")
	})

	it("keeps row identity across reordering and validates the schedule and budget", () => {
		const one = reviewers(plan(), "1", "Sam")
		const two = reviewers(reviewers(one, ""), "2", "sam")
		expect(review(two)).toContain("distinct")
		const moved = reviewers(reviewers(two, "2", "Jo"), "2", undefined, 0)
		expect(review(moved)).toContain("Jo → Sam")
		expect(review({ ...moved, minutes: 15 })).toContain("10 minutes")
		expect(schedule({ ...moved, date: "2026-06-20" })).toContain("inside")
		expect(schedule(moved)).toContain("09:00")
	})

	it("keeps the active page and selection separate from sort and filter", () => {
		const q = queue("All", 2, String, String)
		expect(new Set(q.trail.map((step) => step.id)).size).toBe(q.trail.length)
		expect(q.text).toContain("keyboard")
		const g = dataGrid({ ...grid(), query: "keyboard" }, (next) => next)
		const selected = g.send({ type: "all" })
		expect(selected.selected).toEqual(["B2"])
		expect(dataGrid(selected, (next) => next).send({ type: "sort", key: "status" })).toMatchObject({ selected: ["B2"], sort: [{ key: "status", direction: "asc" }] })
	})

	it("serves a direct route and a Markdown twin without a release", () => {
		expect(pageAt("/downloads")).toMatchObject({ title: "Downloads", index: true })
		expect(twinPath("/downloads")).toBe("/downloads.md")
		expect(downloadsPage().sections.map(({ id }) => id)).toEqual(["showcase", "source-projects", ...targets.map(([id]) => id)])
		expect(JSON.stringify(downloadsPage())).toContain("/docs/components/record-detail#example-work-records")
		expect(JSON.stringify(downloadsPage())).not.toContain("https:")
	})

	it("links only a verified exact asset for the reviewed version and platform", () => {
		const asset = {
			url: `${showcaseReleases}/download/showcase-v1.2.3/uicontext-showcase-1.2.3-desktop-macos-arm64.dmg`,
			sha256: "a".repeat(64), signing: "Ad hoc", requirements: "macOS 15", bytes: 42, verified: true,
		}
		const release: Release = { schema: 1, source: "b".repeat(40), version: "1.2.3", assets: { macos: asset } }
		const releaseUrl = `${showcaseReleases}/tag/showcase-v1.2.3`
		expect(verifiedDownload(release, "macos")).toMatchObject({ url: asset.url, releaseUrl })
		expect(verifiedDownload(release, "linux")).toBeUndefined()
		expect(JSON.stringify(downloadsPage(release))).toContain(asset.url)
		expect(JSON.stringify(downloadsPage(release))).toContain(releaseUrl)
		for (const stale of [{ version: "1.2.4" }, { assets: { linux: asset } }, { assets: { macos: { ...asset, verified: false } } },
			{ assets: { macos: { ...asset, sha256: "" } } }, { assets: { macos: { ...asset, url: "https://example.org/" } } }]) {
			expect(verifiedDownload({ ...release, ...stale }, "macos")).toBeUndefined()
			expect(JSON.stringify(downloadsPage({ ...release, ...stale }))).not.toContain("https:")
		}
	})
})
