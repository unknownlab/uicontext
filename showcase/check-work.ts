import assert from "node:assert/strict"
import type { Page } from "playwright"

export async function checkWork(page: Page, origin: string) {
	const path = "/docs/components/record-detail#example-work-records"
	if ((page.viewportSize()?.width ?? 0) >= 600) {
		await page.goto(`${origin}/docs`)
		await page.getByRole("button", { name: /Search documentation/u }).first().click()
		await page.keyboard.type("work records")
		await page.getByRole("option", { name: /Work records Live example/u }).waitFor()
		await page.keyboard.press("Enter")
		await page.waitForURL(origin + path)
	} else {
		await page.goto(origin + path)
		await page.reload()
	}
	const example = page.locator("[data-doc-example]").filter({ has: page.locator("#example-work-records") })
	const search = example.getByRole("searchbox", { name: "Find work records" })
	await search.fill("zzz")
	await example.getByText("No matching records", { exact: true }).waitFor()
	await search.fill("active")
	const row = example.getByRole("rowheader", { name: "Test keyboard" })
	await row.waitFor()
	if ((page.viewportSize()?.width ?? 0) < 600) {
		await example.getByRole("button", { name: "Open Test keyboard" }).click()
	} else {
		await search.press("Tab")
		await page.keyboard.press("Tab")
		await page.keyboard.press("Enter")
	}
	const dialog = page.getByRole("dialog", { name: "Edit work record" })
	await dialog.waitFor()
	const title = async (value: string) => {
		await dialog.getByRole("button", { name: /^Title:/u }).click()
		const field = dialog.getByRole("textbox", { name: "Title" })
		await field.fill(value)
		await field.press("Enter")
	}
	await title("X")
	await dialog.getByRole("button", { name: "Save record" }).click()
	await dialog.getByText(/at least 3/u).waitFor()
	await title("Check focus")
	const status = dialog.getByRole("button", { name: "Status: Active" })
	await status.click()
	await page.keyboard.press("Escape")
	await dialog.getByText("Check focus", { exact: true }).waitFor()
	await status.click()
	await page.keyboard.press("3")
	await dialog.getByRole("button", { name: "Status: Done" }).waitFor()
	await dialog.getByRole("button", { name: "Save record" }).click()
	await dialog.getByText(/Local save failed/u).waitFor()
	await dialog.getByRole("button", { name: "Retry" }).click()
	await dialog.waitFor({ state: "hidden" })
	const saved = example.getByRole("rowheader", { name: "Check focus" })
	await saved.waitFor()
	assert.equal(await search.inputValue(), "")
	assert(await saved.evaluate((node) => node.closest("tr")?.contains(document.activeElement)))
	await example.getByRole("button", { name: "Reset" }).click()
	await row.waitFor()
	await example.getByRole("button", { name: "Open Test keyboard" }).click()
	await dialog.getByRole("button", { name: "Discard" }).click()
	await example.getByRole("tab", { name: "Code" }).click()
	await example.getByText(/export const WorkRecords/u).first().waitFor()
	assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
}
