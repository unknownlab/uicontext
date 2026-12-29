import { expect, it } from "vitest"
import type { InputGroup } from "../../src/FormControls.ts"
import { editStep, idleEdit, InlineEditMessage as Edit } from "../../src/InlineEdit.core.ts"
import { emptyTags, tagStep, TagInputMessage as Tag } from "../../src/TagInput.core.ts"
import type { InputGroupOptions } from "../../src/native/InputGroup.ts"
import { tagItems } from "../../src/tui/TagInput.ts"
import { editItems } from "../../src/tui/InlineEdit.ts"
import { type Accepts, parity } from "./native.ts"

parity<Accepts<InputGroupOptions, Omit<Parameters<typeof InputGroup>[1], "style">>>(true)

const props = { label: "Project", value: "Old" }
const start = editStep(props, idleEdit, Edit.ClickedText()).state
const draft = editStep(props, start, Edit.UpdatedDraft({ value: " New " })).state
it("commits once across Enter and blur; cancellation and disabling discard a draft", () => {
	const saved = editStep(props, draft, Edit.PressedKey({ key: "Enter" }))
	expect(saved.commit).toBe("New")
	expect(editStep(props, saved.state, Edit.Blurred()).commit).toBeUndefined()
	expect(editStep(props, draft, Edit.PressedKey({ key: "Escape" }))).toEqual({ state: idleEdit })
	expect(editStep({ ...props, disabled: true }, draft, Edit.Blurred())).toEqual({ state: idleEdit })
	expect(editItems({}, props, draft, (msg) => msg).field?.onSubmit).toEqual(Edit.PressedKey({ key: "Enter" }))
})
it("limits code points without splitting a pair and respects allowEmpty", () => {
	expect(editStep({ ...props, maxLength: 1 }, start, Edit.UpdatedDraft({ value: "🪴x" })).state.draft).toBe("🪴")
	const blank = { editing: true, draft: "  " }
	expect(editStep(props, blank, Edit.Blurred()).commit).toBeUndefined()
	expect(editStep({ ...props, allowEmpty: true }, blank, Edit.Blurred()).commit).toBe("")
})
it("retains the trailing draft and reports partially admitted pasted tags", () => {
	const list = { label: "Tags", tags: ["A"], max: 3 }
	const result = tagStep(list, emptyTags, Tag.Typed({ text: "a,b\tc\r\nd;part" }))
	expect(result.change?.tags).toEqual(["A", "b", "c"])
	expect(result.state.text).toBe("part")
	expect(result.state.error).toBeTruthy()
	const full = tagItems({}, { ...list, max: 1 }, emptyTags, (msg) => msg)
	expect(full.field.disabled).toBe(true)
	expect(full.rows[0]?.activate?.()).toEqual(Tag.Removed({ tag: "A" }))
})
it("ignores stale picks and disabled removal, resolves a suggestion by its canonical case", () => {
	const list = { label: "Tags", tags: ["A"], suggestions: ["Blue"], suggestionsOnly: true }
	const typing = { text: "bl", error: null }
	expect(tagStep(list, typing, Tag.Submitted()).change?.tags).toEqual(["A", "Blue"])
	expect(tagStep(list, typing, Tag.Picked({ value: "Red" })).change).toBeUndefined()
	expect(tagStep({ ...list, disabled: true }, typing, Tag.Removed({ tag: "A" })).change).toBeUndefined()
})
