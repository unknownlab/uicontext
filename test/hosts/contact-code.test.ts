import { execFileSync } from "node:child_process"
import { Redacted } from "effect"
import { expect, it } from "vitest"
import { changeIndent, codeFrame } from "../../src/CodeInput.core.ts"
import { addressItems } from "../../src/tui/AddressInput.ts"
import { phoneItems } from "../../src/tui/PhoneInput.ts"
import { secretStep } from "../../src/tui/PasswordInput.ts"

it("does not echo typing or leak a masked password through resize", () => {
	expect(execFileSync("bun", ["--no-install", "test/hosts/password-terminal.ts"], { encoding: "utf8", timeout: 15_000 })).toContain("PASS terminal password")
})
it("replaces a selected range without splitting surrogate pairs and rejects terminal controls", () => {
	const model = { value: Redacted.make("a🪴b"), cursor: 1, anchor: 2 }
	const next = secretStep(model, "insert", "•")
	expect(Redacted.value(next.value)).toBe("a•b")
	expect(secretStep(next, "insert", "\u001b[0m")).toBe(next)
	expect(JSON.stringify(next)).not.toContain("a•b")
})
it("uses only configured calling codes and preserves a rejected controlled number", () => {
	const props = { value: "+14155552671", countries: ["US", "GB"] }
	const model = { text: "not the stored number", code: "US" }
	const picker = { field: "country" as const, query: "+44", edit: () => "edit" }
	const list = phoneItems({}, props, model, picker, (msg) => msg._tag)
	expect(list.items.map((row) => row.id)).toEqual(["filter", "back", "choice:GB"])
	const field = phoneItems({}, props, model, { ...picker, field: null }, (msg) => msg._tag).items[1]
	expect(field && "value" in field && field.value.replace(/\D/gu, "")).toBe("4155552671")
})
it("hides obsolete address matches while looking and keeps manual postal corrections available", () => {
	const value = { country: "US", line1: "Bay", line2: "", city: "", region: "CA", postal: "x" }
	const list = addressItems({}, { label: "Shipping", value, looking: true, suggestions: [{ id: "old", label: "Old", address: value }] },
		["postal"], { field: null, query: "", edit: () => "edit" }, (msg) => msg._tag)
	expect(list.items.some((i) => i.id === "suggest:old")).toBe(false)
	expect(list.items.find((i) => i.id === "postal")).toMatchObject({ error: expect.any(String), control: true })
})
it("normalizes pasted lines, bounds height and changes indentation on just the selected lines", () => {
	const source = codeFrame({ value: "a\r\nb\rc", onInput: String, minRows: 1, maxRows: 2, problems: [{ line: 2, tone: "error", message: "Check" }] })
	expect(source).toMatchObject({ rows: 2, lines: ["a", "b", "c"], invalid: true })
	expect(changeIndent(source.value, 0, 3, "  ", false)?.value).toBe("  a\n  b\nc")
	expect(changeIndent("  a", 3, 3, "  ", true)?.value).toBe("a")
})
