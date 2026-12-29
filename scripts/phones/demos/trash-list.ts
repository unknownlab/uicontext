import { Button } from "../../../src/native/Button.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { type TrashEntry, TrashList } from "../../../src/native/TrashList.ts"
import { padded } from "../demo.ts"

const entries: readonly TrashEntry[] = [
	{ id: "lines", heading: "Round each line", meta: "ENG-42", at: "2026-03-29" },
	{ id: "refund", heading: "Tax on returns", meta: "ENG-37", at: "2026-03-18" },
	{ id: "export", heading: "Export invoices", meta: "ENG-12", at: "2026-03-02" },
]

export default padded((h, state) => {
	const { type, color, space } = themeOf(h)
	const removed = state.get<readonly string[]>("restored", [])
	const remaining = entries.filter((entry) => !removed.includes(entry.id))
	const last = entries.find((entry) => entry.id === removed.at(-1))
	return h.view.style({ gap: space.md }).children(
		h.text.style({ ...type.section, color: color.fg }).children(remaining.length ? "Deleted issues" : "Trash is empty"),
		remaining.length > 0 && TrashList(h, { label: "Deleted issues", entries: remaining, now: "2026-03-31",
			onRestore: (id) => state.to("restored", [...removed, id]) }),
		last && h.view.style({ gap: space.xs }).children(
			h.text.prop("accessibilityLiveRegion", "polite").style({ ...type.body, color: color.fg }).children(`Restored ${last.heading}`),
			Button(h, { label: "Undo", onPress: state.to("restored", removed.slice(0, -1)) }),
		),
	)
})
