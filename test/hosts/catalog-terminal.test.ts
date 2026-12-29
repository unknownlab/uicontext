import { execFileSync } from "node:child_process"
import { expect, it } from "vitest"

it("filters transfer rows and moves only eligible marks through OpenTUI", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/transfer-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal transfer")
})

it("keeps grouped actions, feedback and capped choices usable across a terminal resize", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/choice-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal choices")
})

it("focuses rejected form drafts in a short OpenTUI pane and retries", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/form-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal form")
})

it("runs the terminal controls on OpenTUI's native renderer", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/catalog-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal controls")
})
