import { changeDrafts, type Draft, draftHeading, draftPreview, isBlankDraft } from "../../../src/domain/Drafts.ts"
import { Button } from "../../../src/native/Button.ts"
import { DraftList } from "../../../src/native/DraftList.ts"
import { TextField } from "../../../src/native/TextField.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { padded } from "../demo.ts"

const initial: readonly Draft[] = [
	{ id: "round", title: "Round each line", body: "Use the same precision as the invoice.", at: "2026-03-05", values: {}, template: null },
	{ id: "tax", title: "", body: "# Tax on returns\nReproduce with a partial refund.", at: "2026-03-04", values: {}, template: null },
]

export default padded((h, state) => {
	const { type, color, space } = themeOf(h)
	const drafts = state.get("drafts", initial)
	const editing = drafts.find((d) => d.id === state.get("editing", ""))
	const remove = drafts.find((d) => d.id === state.get("discard", ""))
	const close = { editing: "", discard: "", title: "", body: "" }
	const cancel = Button(h, { label: "Cancel", emphasis: "ghost", onPress: state.put(close) })
	if (editing) {
		const save = { ...editing, title: state.get("title", editing.title), body: state.get("body", editing.body) }
		return h.view.style({ gap: space.md }).children(
			TextField(h, { label: "Title", testID: "title", value: save.title, onChange: state.set("title") }),
			TextField(h, { label: "Description", multiline: true, value: save.body, onChange: state.set("body") }),
			Button(h, { label: "Save draft", tone: "primary", disabled: isBlankDraft(save), onPress: state.put({ ...close,
				drafts: changeDrafts(drafts, { _tag: "Keep", id: editing.id, save, at: "2026-03-06" }) }) }), cancel,
		)
	}
	if (remove) return h.view.style({ gap: space.md }).children(
		h.text.style({ ...type.body, color: color.fg }).children(`Discard “${draftHeading(remove)}”?`),
		Button(h, { label: "Discard draft", tone: "danger", onPress: state.put({ ...close,
			drafts: changeDrafts(drafts, { _tag: "Discard", ids: [remove.id] }) }) }), cancel,
	)
	return h.view.style({ gap: space.md }).children(
		h.text.style({ ...type.section, color: color.fg }).children("Issue drafts"),
		drafts.length ? DraftList(h, { label: "Issue drafts", drafts: drafts.map((draft) => ({ id: draft.id, heading: draftHeading(draft), preview: draftPreview(draft) })),
			onOpen: (id) => {
				const draft = drafts.find((item) => item.id === id)
				return state.put({ editing: id, title: draft?.title, body: draft?.body })
			}, onDiscard: state.set("discard") }) : Button(h, { label: "Reset drafts", onPress: state.to("drafts", initial) }),
	)
})
