import { launchApp } from "@react-native-gpui/testing"
import assert from "node:assert/strict"
import { resolve } from "node:path"

const executable = resolve(process.argv[2])
process.chdir(process.env.TMPDIR ?? "/tmp")
assert(!process.env.RN_GPUI_BUNDLE)
const app = await launchApp({ executable, offscreen: process.env.RN_GPUI_TEST_HEADED !== "1", disableAnimations: true })
try {
	await app.setWindowSize(420, 600)
	await app.waitForIdle()
	const click = async (name) => {
		await app.getByRole("button", { name }).click()
		await app.waitForIdle()
	}
	await app.getByTestId("search").click()
	await app.press("z")
	await app.waitForIdle()
	assert.match(JSON.stringify(await app.tree()), /No results/u)
	await app.press("Backspace")
	await app.waitForIdle()
	await click("Dark theme")
	assert.match(JSON.stringify(await app.tree()), /Light theme/u)
	for (const title of ["Switch", "Checkbox", "Button"]) {
		await click(`${title === "Button" ? "Actions" : "Controls"}: ${title}`)
		if (title === "Button") await click("Add one")
		else await app.getByTestId(title.toLowerCase()).click()
		await app.waitForIdle()
		assert.match(JSON.stringify(await app.tree()), title === "Button" ? /Count: 1/u : /Enabled/u)
		await click("Reset")
		assert.match(JSON.stringify(await app.tree()), title === "Button" ? /Count: 0/u : /Disabled/u)
		await click("Back")
		await app.setWindowSize(340, 540)
	}
	console.log("GPUI interaction passed")
} finally {
	await app.close()
}
