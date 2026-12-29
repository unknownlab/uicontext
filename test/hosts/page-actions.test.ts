import { expect, it } from "vitest"
import { idleChord, type PageKey, pageStep } from "../../src/PageKeys.core.ts"
import { settleCopy } from "../../src/tui/CopyButton.ts"
import { handoffItems } from "../../src/tui/Handoff.ts"

const table: readonly PageKey<string>[] = [
	{ keys: ["g", "i"], message: "inbox" }, { key: "j", message: "next" }, { key: "s", mod: true, whileTyping: true, message: "save" },
]
it("drops stale and blocked prefixes and restarts a mismatched chord", () => {
	const { state } = pageStep(table, idleChord, { key: "g" }, 0)
	expect(pageStep(table, state, { key: "i" }, 10).message).toBe("inbox")
	expect(pageStep(table, state, { key: "i" }, 1000).message).toBeUndefined()
	expect(pageStep(table, state, { key: "i", blocked: true }, 50).state).toBe(idleChord)
	expect(pageStep(table, state, { key: "j" }, 70).message).toBe("next")
})
it("leaves typing, held keys and unrequested modifiers alone", () => {
	for (const press of [{ editable: true }, { repeat: true }, { mod: true }]) expect(pageStep(table, idleChord, { key: "j", ...press }, 0).message).toBeUndefined()
	expect(pageStep(table, idleChord, { key: "s", mod: true, editable: true }, 0).message).toBe("save")
})
it("cannot report a stale successful clipboard attempt after a denial", () => {
	const denial = { attempt: 2, feedback: "failed" } as const
	expect(settleCopy(denial, { attempt: 1, feedback: "copied" })).toBe(denial)
})
it("keeps instructions while switching agent kinds and locks the pending handoff", () => {
	const props = { id: "record", offers: [{ app: { id: "a", name: "Tools" }, state: "ok" as const,
		agents: [true, false].map((coding) => ({ id: String(coding), name: String(coding), coding, goodAt: "Review" })) }] }
	const model = { picked: "a/true", instructions: "Review this", branch: "feature", repository: "", base: "", tried: false, sent: 0 }
	const coding = handoffItems({}, props, model, (msg) => msg._tag)
	expect(coding.items.some((i) => i.id === "branch")).toBe(true)
	const pending = handoffItems({}, { ...props, outcome: { _tag: "Pending", request: "hand:1" } }, { ...model, picked: "a/false" }, (msg) => msg._tag)
	expect(pending.items.some((i) => i.id === "branch")).toBe(false)
	expect(pending.items.find((i) => i.id === "instructions")).toMatchObject({ value: "Review this" })
	expect(pending.items.every((i) => i.disabled)).toBe(true)
})
