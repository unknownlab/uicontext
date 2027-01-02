import { readdirSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { blocks } from "../scripts/blocks.ts"
import { starters } from "../scripts/starters.ts"
import { screenshotHref, sourceExamples, sourceHosts } from "../www/src/sourceExamples.ts"

// The catalog and the landing page show /previews/<slug>-<appearance>.webp for every template and
// block. `bun run previews <slug>` makes them; this keeps them from going missing or piling up.
const folder = new URL("../www/public/previews/", import.meta.url)
const files = new Set(readdirSync(folder).filter((file) => file.endsWith(".webp")))
const slugs = [...Object.keys(starters), ...Object.keys(blocks)]
const filesOf = (slug: string) => ["light", "dark"].map((appearance) => `${slug}-${appearance}.webp`)
const screenshots = sourceExamples.flatMap(({ slug, keyboard }) => sourceHosts.flatMap((host) =>
	keyboard?.[host] ? [screenshotHref(slug, host).slice("/previews/".length)] : []))
const wanted = [...slugs.flatMap(filesOf), ...screenshots]

describe("preview thumbnails", () => {
	it("has a light and a dark thumbnail for every template and block", () => {
		const missing = slugs.filter((slug) => filesOf(slug).some((file) => !files.has(file)))
		expect(missing, `Missing thumbnails. Run: bun run previews ${missing.join(" ")}`).toEqual([])
	})

	it("has a renderer screenshot for each downloadable project", () => {
		expect(screenshots.filter((file) => !files.has(file))).toEqual([])
	})

	it("keeps no thumbnail that nothing shows", () => {
		const orphans = [...files].filter((file) => !wanted.includes(file))
		expect(orphans, "These thumbnails belong to no template or block. Delete them from www/public/previews.").toEqual([])
	})
})
