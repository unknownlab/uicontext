import { execFileSync } from "node:child_process"
import { expect, it } from "vitest"
import { logIndex, logWindow, moveLog } from "../../src/LogViewer.core.ts"

it("retains a paused ID across appends, handles rotation and follows only after End", () => {
	const lines = Array.from({ length: 60 }, (_, i) => ({ id: `${i}`, time: "", message: "worker", level: i % 2 ? "error" as const : "info" as const }))
	const first = logIndex(lines.slice(0, 40), ["error"], "WORK")
	const cursor = moveLog(first, null, "pageup", 5)
	expect(cursor).toBe("29")
	const later = logIndex(lines, ["error"])
	expect(logWindow(later, cursor, 3).rows.map((r) => r.id)).toEqual(["27", "29", "31"])
	const rotated = logIndex(lines.slice(40), ["error"])
	expect(logWindow(rotated, cursor, 1).rows[0]?.id).toBe("41")
	expect(logWindow(rotated, moveLog(rotated, cursor, "end", 1), 1).rows[0]?.id).toBe("59")
	expect(logWindow(logIndex([]), null, 5).rows).toEqual([])
})

it("drives the windowed OpenTUI log by pointer and keyboard across a resize", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/log-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal log")
})
