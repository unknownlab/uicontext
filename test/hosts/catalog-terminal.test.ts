import { execFileSync } from "node:child_process"
import { expect, it } from "vitest"

it("runs the terminal controls on OpenTUI's native renderer", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/catalog-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal controls")
})
