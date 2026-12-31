import assert from "node:assert/strict"
import { checkWork } from "./check-work.ts"
import { chromium } from "playwright"
import { distOrigin, serveDist } from "../scripts/check-pages.ts"

const executablePath = process.env["CHROME_PATH"]
const browser = await chromium.launch(executablePath ? { executablePath } : {})
try {
	for (const colorScheme of ["light", "dark"] as const) {
		for (const width of [320, 1280]) {
			const context = await browser.newContext({ colorScheme, viewport: { width, height: 800 } })
			await context.route("**/*", (route) => route.abort())
			await serveDist(context)
			const page = await context.newPage()
			const response = await page.goto(`${distOrigin}/downloads`)
			assert.equal(response?.status(), 200)
			await page.getByRole("heading", { level: 1, name: "Downloads" }).waitFor()
			assert.equal(await page.locator('a[href*="/releases/download/"]').count(), 0)
			assert.equal(await page.getByText("No verified download available yet.", { exact: true }).count(), 7)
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
}
