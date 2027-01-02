import { readFileSync } from "node:fs"
import { strFromU8, unzipSync } from "fflate"
import { expect, it } from "vitest"
import { sourceArchives } from "../www/sources.plugin.ts"
import { downloadsPage } from "../www/src/downloads.ts"
import { screenshotHref, sourceExamples, sourceHosts, sourceHref } from "../www/src/sourceExamples.ts"

it("ships standalone sources for the advertised GPUI and OpenTUI apps, not binaries or a web-only entry", () => {
	const archives = sourceArchives()
	const downloads = JSON.stringify(downloadsPage())
	expect(archives).toHaveLength(4)
	for (const app of sourceExamples) {
		for (const host of sourceHosts) {
			if (!app.keyboard?.[host]) continue
			const href = sourceHref(app.slug, host)
			expect(downloads).toContain(href)
			const files = unzipSync(archives.find((item) => item.href === href)!.source)
			const root = `${app.slug}-${host}/`
			const file = (name: string) => strFromU8(files[root + name]!)
			const main = `src/templates/${app.dir}/${host}/main.ts`
			expect(file("index.ts")).toContain(main)
			expect(file(main)).toBe(readFileSync(main, "utf8"))
			expect(file("LICENSE")).toBe(readFileSync("LICENSE", "utf8"))
			expect(file("README.md")).toContain(app.keyboard[host])
			expect(readFileSync(`www/public${screenshotHref(app.slug, host)}`).toString("ascii", 8, 12)).toBe("WEBP")
			expect(Object.keys(files).every((path) => path.startsWith(root) && !/\.\.|node_modules|\.env|\.exe|\.dmg|\.hbc/u.test(path))).toBe(true)
			const pkg = JSON.parse(file("package.json"))
			expect(file("bun.lock")).toContain(pkg.name)
			if (host === "desktop") {
				expect(pkg.scripts.build).toContain("--renderer fabric")
				expect(file("desktop/metro.config.js")).toContain("metro.base.mjs")
				expect(file(".github/workflows/desktop.yml")).toContain("on: workflow_dispatch")
			} else {
				expect(pkg.scripts["build:linux"]).toContain("cross.mjs linux")
				expect(pkg.scripts["build:windows"]).toContain("cross.mjs windows")
				expect(file("cross.mjs")).toContain("opentui.dll")
			}
		}
	}
})
