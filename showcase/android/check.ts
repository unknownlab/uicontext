import { execFileSync } from "node:child_process"
import { strict as assert } from "node:assert"
import { catalog } from "../shared/catalog.ts"

const apk = process.argv[2]
if (!apk) throw Error("Pass the unsigned APK path")
const bundle = execFileSync("unzip", ["-p", apk, "assets/index.android.bundle"], { maxBuffer: 32 * 1024 * 1024 })
assert.equal(bundle.subarray(0, 8).toString("hex"), "c61fbc03c103191f", "Expected Hermes bytecode")
const entries = catalog("native")
for (const { id, title } of entries) {
	assert(bundle.includes(id) && bundle.includes(title), `Missing catalog entry: ${id}`)
}
for (const marker of ["ShowcaseTables", "ShowcaseDashboard", "ShowcaseIssues", "ShowcaseShop", "ShowcaseAssistant", "ShowcaseChat", "Review order", "Draft export", "Release window", "Delete record?", "npx shadcn@latest add"]) {
	assert(bundle.includes(marker), `Missing scenario: ${marker}`)
}
for (const marker of ["DesktopDataGrid", "DesktopAccounts", "OpenTuiHost"]) assert(!bundle.includes(marker), `Unexpected renderer: ${marker}`)
console.log(`Hermes: ${entries.length} Android entries, ${bundle.length} bytes (bundle inspection only)`)
