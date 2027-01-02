import assert from "node:assert/strict"
import { checkWork } from "./check-work.ts"
import { chromium } from "playwright"
import { readFileSync } from "node:fs"
import { unzipSync } from "fflate"
import { fileURLToPath } from "node:url"
import { preview } from "vite"
import { macDownload, reviewed, targets, verifiedDownload } from "../www/src/downloads.ts"

const executablePath = process.env["CHROME_PATH"]
const browser = await chromium.launch(executablePath ? { executablePath } : {})
// Browser downloads can bypass Playwright's request interception. Serve the built ZIPs over HTTP.
const host = "127.0.0.1"
const server = await preview({ configFile: false, root: fileURLToPath(new URL("../www", import.meta.url)), preview: { host, port: 0 } })
try {
	const address = server.httpServer.address()
	assert(address && typeof address === "object")
	const distOrigin = `http://${host}:${address.port}`
	for (const colorScheme of ["light", "dark"] as const) {
		for (const width of [320, 1280]) {
			const context = await browser.newContext({ colorScheme, viewport: { width, height: 800 } })
			await context.route((url) => url.origin !== distOrigin, (route) => route.abort())
			const page = await context.newPage()
			const response = await page.goto(`${distOrigin}/downloads`)
			assert.equal(response?.status(), 200)
			await page.getByRole("heading", { level: 1, name: "Downloads" }).waitFor()
			const assets = targets.flatMap(([id]) => verifiedDownload(reviewed, id) ?? [])
			assert.deepEqual(await page.locator('a[href*="/releases/download/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href"))), assets.map((asset) => asset.url))
			assert.deepEqual(await page.locator('a[href*="/releases/tag/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href"))), assets.map((asset) => asset.releaseUrl))
			assert.equal(await page.getByText("No verified download available yet.", { exact: true }).count(), targets.length - assets.length)
			assert.equal(await page.locator('a[download][href^="/examples/"][href$=".zip"]').count(), 4)
			assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
			await page.goto(`${distOrigin}/`)
			await page.locator('[data-app-island^="hero:"]:not([inert])').first().waitFor({ state: "attached" })
			await page.getByRole("tab", { name: "SaaS dashboard", exact: true }).click()
			const target = page.getByRole("combobox", { name: "Install target" })
			for (const host of ["desktop", "tui", "native", "web"]) {
				await target.selectOption(host)
				const item = host === "web" ? "saas-dashboard" : `saas-dashboard-${host}`
				await page.locator('[data-landing="actions"] code:visible').filter({ hasText: `/r/${item}.json` }).waitFor()
			}
			assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
			await page.getByRole("link", { name: "Desktop & terminal", exact: true }).click()
			await page.waitForURL(`${distOrigin}/#desktop-terminal`)
			const section = page.locator("#desktop-terminal")
			assert.equal(await section.locator("img").count(), 4)
			assert.deepEqual(await section.locator('a[href*="/releases/"]').evaluateAll((links) => links.map((a) => a.getAttribute("href"))), macDownload ? [macDownload.url, macDownload.releaseUrl] : [])
			for (const project of ["tables-desktop", "tables-tui", "saas-dashboard-desktop", "saas-dashboard-tui"]) {
				const picture = section.locator(`img[src="/previews/${project}.webp"]`)
				await picture.scrollIntoViewIfNeeded()
				await picture.evaluate((img: HTMLImageElement) => img.decode())
				const pending = page.waitForEvent("download")
				await section.locator(`a[download="${project}.zip"]`).click()
				const download = await pending
				assert.equal(download.suggestedFilename(), `${project}.zip`)
				assert(unzipSync(readFileSync(await download.path()))[`${project}/index.ts`])
				await download.delete()
			}
			const link = page.getByRole("link", { name: "Showcase downloads" })
			await link.focus()
			await page.keyboard.press("Enter")
			await page.waitForURL(`${distOrigin}/downloads`)
			await page.getByRole("heading", { level: 1, name: "Downloads" }).waitFor()
			await page.getByRole("link", { name: "Try Work records" }).first().click()
			await page.waitForURL(`${distOrigin}/docs/components/record-detail#example-work-records`)
			await page.getByRole("searchbox", { name: "Find work records" }).waitFor()
			await checkWork(page, distOrigin)
			await context.close()
			console.log(`Downloads passed: ${colorScheme} ${width}px`)
		}
	}
} finally {
	await browser.close()
	await server.close()
}
